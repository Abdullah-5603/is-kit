import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [repositoryRoot, consumer, compilerEntry] = process.argv
  .slice(2)
  .map((arg) => resolve(arg));
const provideApplicationContext = process.argv.includes('--with-context');
const { default: ts } = await import(pathToFileURL(compilerEntry));
const docs = [
  'docs/app/(en)/api-reference/define/page.tsx',
  'docs/app/(en)/api-reference/logic/page.tsx',
  'docs/app/(en)/api-reference/object/page.tsx',
  'docs/app/(en)/api-reference/parse/page.tsx',
  'docs/app/(en)/api-reference/predicate/page.tsx',
  'docs/app/(en)/api-reference/primitive/page.tsx',
  'docs/app/(en)/guides/best-practices/page.tsx',
  'docs/app/(en)/guides/filter-null-and-undefined/page.tsx',
  'docs/app/(en)/guides/where-to-validate/page.tsx'
];
const markdown = [
  'README.md',
  'docs/agent-rules.md',
  'plugins/is-kit/skills/use-is-kit/references/guard-selection.md',
  'plugins/is-kit/skills/use-is-kit/references/migration-checklist.md',
  'plugins/is-kit/skills/use-is-kit/references/object-validation.md'
];
const directory = join(consumer, 'documentation');
mkdirSync(directory, { recursive: true });
const inputs = [];

function save(code, label) {
  if (!/from ['"]is-kit['"]/.test(code)) return;
  const name = join(directory, 'example-' + String(inputs.length + 1) + '.mts');
  const applicationContext =
    provideApplicationContext &&
    code.includes('type PostResponse = ApiResponse')
      ? `
type ApiResponse<Path, Method> = { id: number; title: string; summary?: string };
declare function fetchPost(): Promise<unknown>;
declare function renderPost(post: PostResponse): void;
`
      : '';
  writeFileSync(name, code + applicationContext);
  inputs.push({ name, label });
}

for (const path of docs) {
  const source = ts.createSourceFile(
    path,
    readFileSync(join(repositoryRoot, path), 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      ts.isNoSubstitutionTemplateLiteral(node.initializer)
    ) {
      save(node.initializer.text, path + ' / ' + node.name.getText(source));
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

for (const path of markdown) {
  const content = readFileSync(join(repositoryRoot, path), 'utf8');
  for (const match of content.matchAll(
    /^```(?:ts|typescript)[^\S\n]*\n([\s\S]*?)^```\s*$/gm
  )) {
    const line = content.slice(0, match.index).split('\n').length;
    save(match[1], path + ':' + line);
  }
}

for (const exactOptionalPropertyTypes of [false, true]) {
  const program = ts.createProgram(
    inputs.map(({ name }) => name),
    {
      exactOptionalPropertyTypes,
      module: ts.ModuleKind.NodeNext,
      strict: true,
      target: ts.ScriptTarget.ES2022,
      noEmit: true,
      types: []
    }
  );
  const errors = ts.getPreEmitDiagnostics(program);
  console.log({
    exactOptionalPropertyTypes,
    snippets: inputs.length,
    errors: errors.length
  });
  for (const error of errors) {
    const source = inputs.find(({ name }) => name === error.file?.fileName);
    console.log(
      source?.label,
      error.code,
      ts.flattenDiagnosticMessageText(error.messageText, ' ')
    );
  }
  if (errors.length) process.exitCode = 1;
}

const isolated = join(directory, 'isolated.mts');
const snippet = inputs.find(({ label }) =>
  label.endsWith(' / declarationSample')
);
if (snippet) {
  writeFileSync(isolated, readFileSync(snippet.name, 'utf8'));
  const program = ts.createProgram([isolated], {
    module: ts.ModuleKind.NodeNext,
    strict: true,
    declaration: true,
    emitDeclarationOnly: true,
    isolatedDeclarations: true,
    types: []
  });
  const emit = program.emit();
  const errors = [...ts.getPreEmitDiagnostics(program), ...emit.diagnostics];
  console.log({ isolatedDeclarations: true, errors: errors.length });
  if (errors.length) process.exitCode = 1;
}
