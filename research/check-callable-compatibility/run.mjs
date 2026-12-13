import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const source = dirname(fileURLToPath(import.meta.url));
const [publishedTar, candidateTar, compilers] = process.argv
  .slice(2)
  .map((arg) => resolve(arg));
assert.ok(
  publishedTar && candidateTar && compilers,
  'Usage: node run.mjs <published.tgz> <candidate.tgz> <directory containing ts54 through ts70>'
);
const work = mkdtempSync(join(tmpdir(), 'is-kit-562-matrix-'));
const review = '378a05b3d519f7589a7a441a373675b8dfa45245';
const reviewPath = 'research/check-integration';
const compilersByName = {
  ts54: '5.4.5',
  ts55: '5.5.4',
  ts56: '5.6.3',
  ts57: '5.7.3',
  ts58: '5.8.3',
  ts59: '5.9.3',
  ts60: '6.0.3',
  ts70: '7.0.2'
};
const names = {
  and: 'andCheck',
  safeParse: 'safeParseCheck',
  safeParseWith: 'safeParseCheckWith'
};
const variants = [
  'published',
  'candidate',
  'named-two',
  'named-three',
  'object',
  'subpath',
  'deferred'
];
const matrixReview = {
  'review-legacy.ts': `${reviewPath}/legacy.ts`,
  'review-adapters.ts': `${reviewPath}/repros/legacy-adapters.ts`,
  'review-check.ts': 'tests/typescript-compatibility/check-integration.ts'
};
const read = (file) => readFileSync(file, 'utf8');
const candidatePackage = join(work, 'candidate', 'node_modules', 'is-kit');
const publishedPackage = join(work, 'published', 'node_modules', 'is-kit');

function extract(tar, target) {
  mkdirSync(target, { recursive: true });
  execFileSync('tar', ['-xf', tar, '-C', target, '--strip-components=1']);
}

function prototype(pkg, variant) {
  const keys = Object.keys(names).filter(
    (key) => variant !== 'named-two' || key !== 'safeParseWith'
  );
  writeDeclarations(pkg, variant, keys);
  writeRuntime(pkg, variant, keys);
}

function writeDeclarations(pkg, variant, keys) {
  for (const ext of ['.d.ts', '.d.mts']) {
    const file = join(pkg, 'dist', `index${ext}`);
    const publicAlias = variant === 'subpath' || variant.startsWith('named-');
    const aliases = [];
    const originals = read(file);
    const legacy = originals.replace(
      /^export declare function (and|safeParse|safeParseWith)<[^\n]*\bCheck<[^\n]*\n/gm,
      (line, name) => {
        if (keys.includes(name) && variant !== 'deferred') {
          aliases.push(
            line
              .trimEnd()
              .replace(
                `export declare function ${name}<`,
                `${publicAlias ? 'export ' : ''}declare function ${names[name]}<`
              )
          );
        }
        return '';
      }
    );
    const expected = { deferred: 0, 'named-two': 5 }[variant] ?? 6;
    assert.equal(aliases.length, expected, variant);
    // Verify every legacy overload against the published artifact.
    const all =
      /^export declare function (and|safeParse|safeParseWith)[<(].*$/gm;
    assert.deepEqual(
      legacy.match(all),
      read(join(publishedPackage, 'dist', `index${ext}`)).match(all)
    );
    const object =
      variant === 'object'
        ? `export declare const checks: { ${keys.map((key) => `${key}: typeof ${names[key]};`).join(' ')} };`
        : '';
    if (variant === 'subpath') {
      // The private Check symbol remains in the root declaration.
      writeFileSync(
        join(pkg, 'dist', `check${ext}`),
        "import type { Check, Refinement, ParseResult } from './index.js';\n" +
          'type Evidence<A, B extends A> = Refinement<A, B> | Check<A, B>;\n' +
          aliases
            .map((line) =>
              keys.reduce(
                (value, key) =>
                  value.replace(`function ${names[key]}<`, `function ${key}<`),
                line
              )
            )
            .join('\n') +
          '\n'
      );
    }
    writeFileSync(
      file,
      [legacy, ...(variant === 'subpath' ? [] : aliases), object, ''].join('\n')
    );
  }
}

function writeRuntime(pkg, variant, keys) {
  if (variant === 'subpath') {
    const file = join(pkg, 'package.json');
    const manifest = JSON.parse(read(file));
    manifest.exports['./check'] = {
      types: './dist/check.d.ts',
      import: './dist/check.mjs',
      require: './dist/check.js'
    };
    writeFileSync(file, JSON.stringify(manifest, null, 2));
    writeFileSync(
      join(pkg, 'dist', 'check.mjs'),
      `export { ${keys.join(', ')} } from './index.mjs';\n`
    );
    writeFileSync(
      join(pkg, 'dist', 'check.js'),
      `const kit = require('./index.js');\n${keys.map((key) => `exports.${key} = kit.${key};`).join('\n')}\n`
    );
  } else if (variant === 'object') {
    const fields = `{ ${keys.join(', ')} }`;
    const esm = join(pkg, 'dist', 'index.mjs');
    const cjs = join(pkg, 'dist', 'index.js');
    writeFileSync(esm, read(esm) + `\nexport const checks = ${fields};\n`);
    writeFileSync(cjs, read(cjs) + `\nexports.checks = ${fields};\n`);
  } else if (variant.startsWith('named-')) {
    const esm = join(pkg, 'dist', 'index.mjs');
    const cjs = join(pkg, 'dist', 'index.js');
    writeFileSync(
      esm,
      read(esm) +
        `\nexport { ${keys.map((key) => `${key} as ${names[key]}`).join(', ')} };\n`
    );
    writeFileSync(
      cjs,
      read(cjs) +
        '\n' +
        keys.map((key) => `exports.${names[key]} = ${key};`).join('\n') +
        '\n'
    );
  }
}

function operations(variant) {
  if (variant.startsWith('named-'))
    return `export { ${Object.values(names)
      .filter(
        (name) => variant !== 'named-two' || name !== 'safeParseCheckWith'
      )
      .join(', ')} } from 'is-kit';\n`;
  if (variant === 'object')
    return (
      "import { checks } from 'is-kit';\n" +
      `export const { ${Object.entries(names)
        .map(([key, name]) => `${key}: ${name}`)
        .join(', ')} } = checks;\n`
    );
  const specifier = variant === 'subpath' ? 'is-kit/check' : 'is-kit';
  return `export { ${Object.entries(names)
    .map(([key, name]) => `${key} as ${name}`)
    .join(', ')} } from '${specifier}';\n`;
}

function candidateErrors(contents, marker) {
  let count = 0;
  const lines = contents.split('\n').map((line) => {
    if (!marker(line)) return line;
    count++;
    return `// @ts-expect-error The current export requires the Check signature.\n${line}`;
  });
  assert.ok(count > 0);
  return lines.join('\n');
}

extract(publishedTar, publishedPackage);
extract(candidateTar, candidatePackage);
for (const variant of variants) {
  const cwd = join(work, variant);
  const pkg = join(cwd, 'node_modules', 'is-kit');
  const current = variant === 'candidate';
  const published = variant === 'published';
  if (!current && !published) {
    cpSync(candidatePackage, pkg, { recursive: true });
    prototype(pkg, variant);
  }
  const oldAlias = join(cwd, 'node_modules', 'legacy-kit');
  cpSync(publishedPackage, oldAlias, { recursive: true });
  const oldManifest = join(oldAlias, 'package.json');
  // Both tarballs report is-kit@1.17.2. Give the second declaration tree a
  // distinct package ID so TypeScript cannot deduplicate the two artifacts.
  writeFileSync(
    oldManifest,
    JSON.stringify({
      ...JSON.parse(read(oldManifest)),
      name: 'legacy-kit'
    })
  );
  const fixtures = ['substitution.ts', 'cross-assignment.ts'];
  for (const file of fixtures) {
    const contents = read(join(source, file));
    writeFileSync(
      join(cwd, file),
      current
        ? candidateErrors(contents, (line) => line.includes('// legacy-only'))
        : contents
    );
  }
  for (const [file, path] of Object.entries(matrixReview)) {
    if (file === 'review-check.ts' && !current) continue;
    const contents = execFileSync('git', ['show', `${review}:${path}`], {
      cwd: source,
      encoding: 'utf8'
    });
    writeFileSync(
      join(cwd, file),
      current && file === 'review-adapters.ts'
        ? candidateErrors(contents, (line) =>
            /^  (safeParseWith: parseWith|and: compose),$/.test(line)
          )
        : contents
    );
    fixtures.push(file);
  }
  const usesOperations = !published && variant !== 'deferred';
  writeFileSync(join(cwd, 'package.json'), '{"type":"module"}\n');
  if (usesOperations) {
    writeFileSync(join(cwd, 'check-operations.ts'), operations(variant));
    for (const file of [
      'check-apis.ts',
      ...(variant === 'named-two' ? [] : ['curried.ts'])
    ]) {
      const contents = read(join(source, file)).replaceAll(
        "'check-operations'",
        "'./check-operations.js'"
      );
      writeFileSync(join(cwd, file), contents);
      fixtures.push(file);
    }
  }
  const tests = current
    ? ['overload-order.ts', 'safe-parse-witness.ts', 'conditional-witness.ts']
    : variant === 'deferred'
      ? ['deferred.ts']
      : variant === 'named-two'
        ? ['two-helpers.ts']
        : [];
  for (const file of tests) {
    copyFileSync(join(source, file), join(cwd, file));
    fixtures.push(file);
  }
  if (!published) {
    copyFileSync(join(source, 'runtime.mjs'), join(cwd, 'runtime.mjs'));
    console.log(
      execFileSync(process.execPath, ['runtime.mjs', variant], {
        cwd,
        encoding: 'utf8'
      }).trim()
    );
  }
  writeFileSync(
    join(cwd, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        noUncheckedIndexedAccess: true,
        module: 'NodeNext',
        target: 'ES2022',
        types: [],
        noEmit: true
      },
      files: fixtures
    })
  );
}

for (const file of ['safe-parse-witness.ts', 'conditional-witness.ts']) {
  console.log(
    execFileSync(process.execPath, ['--experimental-strip-types', file], {
      cwd: join(work, 'candidate'),
      encoding: 'utf8'
    }).trim()
  );
}

console.log(`Matrix project and diagnostics: ${work}`);
const jobs = [];
for (const [compiler, version] of Object.entries(compilersByName)) {
  if (
    process.env.IS_KIT_MATRIX_VERSION &&
    version !== process.env.IS_KIT_MATRIX_VERSION
  )
    continue;
  const bin = join(compilers, compiler, 'bin', 'tsc');
  const result = execFileSync(bin, ['--version'], { encoding: 'utf8' });
  assert.equal(result.trim(), `Version ${version}`);
  for (const exact of ['false', 'true']) {
    for (const variant of variants) jobs.push({ bin, version, exact, variant });
  }
}
let failures = 0;
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let job; (job = jobs.shift());) {
      const { bin, version, exact, variant } = job;
      const id = `${version} ${exact} ${variant}`;
      const cwd = join(work, variant);
      try {
        await exec(
          bin,
          [
            '-p',
            '.',
            '--exactOptionalPropertyTypes',
            exact,
            '--pretty',
            'false'
          ],
          { cwd }
        );
        console.log(`PASS ${id}`);
      } catch (error) {
        failures++;
        const details = error.stdout + error.stderr;
        writeFileSync(join(work, `${id.replaceAll(' ', '-')}.log`), details);
        console.error(`FAIL ${id}\n${details}`);
      }
    }
  })
);
process.exitCode = failures ? 1 : 0;
