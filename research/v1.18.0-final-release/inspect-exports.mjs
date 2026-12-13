import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [baselineDir, candidateDir, typescriptEntry] = process.argv.slice(2);
const { default: ts } = await import(pathToFileURL(typescriptEntry));

async function inspect(dir) {
  const pkg = join(dir, 'node_modules', 'is-kit');
  const manifest = JSON.parse(
    await readFile(join(pkg, 'package.json'), 'utf8')
  );
  const { import: esm, require: cjs, types } = manifest.exports['.'];
  const esmNames = Object.keys(
    await import(pathToFileURL(join(pkg, esm)))
  ).sort();
  const cjsNames = Object.keys(
    createRequire(import.meta.url)(join(pkg, cjs))
  ).sort();
  assert.deepEqual(esmNames, cjsNames);

  const declarations = [types, './dist/index.d.mts'].map((entry) =>
    join(pkg, entry)
  );
  const program = ts.createProgram(declarations, {
    module: ts.ModuleKind.NodeNext,
    strict: true
  });
  const checker = program.getTypeChecker();
  const typeNames = declarations.map((entry) =>
    checker
      .getExportsOfModule(
        checker.getSymbolAtLocation(program.getSourceFile(entry))
      )
      .map((symbol) => symbol.getName())
      .sort()
  );
  assert.deepEqual(...typeNames);

  for (const [source, symbols] of [
    [await readFile(join(pkg, types), 'utf8'), typeNames[0]],
    [await readFile(join(pkg, esm), 'utf8'), esmNames],
    [await readFile(join(pkg, cjs), 'utf8'), cjsNames]
  ]) {
    assert.ok(!symbols.includes('checkOutput'));
    if (symbols.includes('Check'))
      assert.match(source, /declare const checkOutput: unique symbol/);
    else assert.doesNotMatch(source, /checkOutput/);
  }
  return { manifest, esmNames, typeNames: typeNames[0] };
}

const baseline = await inspect(baselineDir);
const candidate = await inspect(candidateDir);
assert.deepEqual(baseline.manifest, candidate.manifest);
for (const [list, added] of [
  ['esmNames', ['constraint']],
  ['typeNames', ['Check', 'constraint']]
]) {
  assert.deepEqual(
    baseline[list].filter((name) => !candidate[list].includes(name)),
    []
  );
  assert.deepEqual(
    candidate[list].filter((name) => !baseline[list].includes(name)),
    added
  );
  console.log(
    list,
    baseline[list].length,
    '->',
    candidate[list].length,
    'additions:',
    added
  );
}
