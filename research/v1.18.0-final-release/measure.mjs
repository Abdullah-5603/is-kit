import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const legacy = {
  primitive:
    "import { isNumberPrimitive } from 'is-kit'; export const run = isNumberPrimitive;",
  and: "import { and, isNumberPrimitive, predicateToRefine } from 'is-kit'; export const run = and(isNumberPrimitive, predicateToRefine(n => n > 0));",
  safeParse:
    "import { and, isNumberPrimitive, predicateToRefine, safeParse } from 'is-kit'; const positive = and(isNumberPrimitive, predicateToRefine(n => n > 0)); export const run = x => safeParse(positive, x);",
  safeParseWith:
    "import { and, isNumberPrimitive, predicateToRefine, safeParseWith } from 'is-kit'; export const run = safeParseWith(and(isNumberPrimitive, predicateToRefine(n => n > 0)));",
  all: "export * from 'is-kit';"
};
const optIn = {
  constraint:
    "import { constraint } from 'is-kit'; export const run = constraint(n => n > 0);",
  checkAnd: legacy.and.replaceAll('predicateToRefine', 'constraint'),
  checkUnion:
    "import { and, constraint, isNumberPrimitive, isString } from 'is-kit'; const positive = and(isNumberPrimitive, constraint(n => n > 0)); const nonempty = and(isString, constraint(s => s.length > 0)); export const select = flag => and(flag ? positive : nonempty, constraint(x => x !== 'skip'));",
  unusedConstraint:
    "import { constraint, isNumberPrimitive } from 'is-kit'; export const run = isNumberPrimitive;",
  empty: 'export const run = x => x;',
  unusedModule: "import 'is-kit'; export const run = x => x;",
  reportedSchema:
    "import { arrayOf, isNumber, isString, struct } from 'is-kit'; export const validate = struct({ name: isString, scores: arrayOf(isNumber) });",

  checkParse: legacy.safeParse.replaceAll('predicateToRefine', 'constraint'),
  checkParseWith: legacy.safeParseWith.replaceAll(
    'predicateToRefine',
    'constraint'
  )
};

async function load(directory) {
  const consume = createRequire(join(resolve(directory), 'consumer.cjs'));
  const root = resolve(dirname(consume.resolve('is-kit')), '..');
  const manifest = JSON.parse(
    await readFile(join(root, 'package.json'), 'utf8')
  );
  const esm = join(root, manifest.exports['.'].import);
  return { esm, runtime: await import(pathToFileURL(esm)) };
}

async function measureBytes(rolldown, directory, label, fixtures) {
  const results = {};
  const root = resolve(directory, 'release-bundle-fixtures');
  await mkdir(root, { recursive: true });
  for (const [fixture, contents] of Object.entries(fixtures)) {
    const entry = join(root, fixture + '.mjs');
    await writeFile(entry, contents);
    const bundle = await rolldown({
      input: entry,
      cwd: resolve(directory),
      platform: 'neutral',
      transform: { target: 'es2022' }
    });
    try {
      const {
        output: [chunk]
      } = await bundle.generate({
        format: 'esm',
        minify: true,
        comments: false
      });
      const { code } = chunk;
      if (['primitive', 'checkUnion', 'reportedSchema'].includes(fixture)) {
        const {
          output: [expanded]
        } = await bundle.generate({ format: 'esm' });
        const outputDirectory = process.env.IS_KIT_BUNDLE_OUTPUT;
        if (outputDirectory) {
          await writeFile(
            join(outputDirectory, `${fixture}-${label}.mjs`),
            expanded.code
          );
        }
      }
      results[fixture] = [
        Buffer.byteLength(code),
        gzipSync(code, { level: 9 }).length
      ];
    } finally {
      await bundle.close();
    }
  }
  return results;
}

function workloads(kit, mode) {
  const {
    and,
    constraint,
    isNumberPrimitive,
    predicateToRefine,
    safeParse,
    safeParseWith
  } = kit;
  const positive = (n) => n > 0;
  const condition =
    mode === 'check' ? constraint(positive) : predicateToRefine(positive);
  const composed = and(isNumberPrimitive, condition);
  const curried = safeParseWith(composed);
  return {
    primitive: isNumberPrimitive,
    and: composed,
    safeParse: (input) => safeParse(composed, input).valid,
    safeParseWith: (input) => curried(input).valid,
    rawOrConstraint: mode === 'check' ? constraint(positive) : positive
  };
}

const input = [
  7,
  -1,
  0,
  'skip',
  4,
  -2,
  null,
  2,
  NaN,
  8,
  1,
  undefined,
  -3,
  0.1,
  -0.5,
  0
];
// In each case the result is consumed, and the inputs mix success with failure.
function run(invoke, iterations) {
  let total = 0;
  const start = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    total += Number(invoke(input[i & 15]));
  }
  return [Number(process.hrtime.bigint() - start) / iterations, total];
}

const batches = 3;
const samplesPerBatch = 7;
const iterations = 2_000_000;
const warmup = 500_000;
const [first, second, third, fourth] = process.argv.slice(2);

if (first === '--timing') {
  const { runtime } = await load(second);
  const invoke = workloads(runtime, third)[fourth];
  const [, expected] = run(invoke, warmup);
  const times = [];
  for (let sample = 0; sample < samplesPerBatch; sample++) {
    const [duration, total] = run(invoke, iterations);
    assert.equal(total, expected * (iterations / warmup));
    times.push(duration);
  }
  console.log(JSON.stringify({ times, expected }));
} else {
  const [baselineDirectory, candidateDirectory, rolldownEntry] = [
    first,
    second,
    third
  ];
  if (!rolldownEntry) {
    throw new Error(
      'Pass the baseline and candidate consumer directories and the Rolldown module entry'
    );
  }
  const { rolldown } = await import(pathToFileURL(resolve(rolldownEntry)));
  const baseline = await load(baselineDirectory);
  console.log(
    JSON.stringify(
      {
        node: process.version,
        baseline: await measureBytes(rolldown, baselineDirectory, 'baseline', {
          ...legacy,
          ...Object.fromEntries(
            ['reportedSchema', 'empty', 'unusedModule'].map((name) => [
              name,
              optIn[name]
            ])
          )
        }),
        candidate: await measureBytes(
          rolldown,
          candidateDirectory,
          'candidate',
          {
            ...legacy,
            ...optIn
          }
        )
      },
      null,
      2
    )
  );

  const sets = [
    [baselineDirectory, 'legacy'],
    [candidateDirectory, 'legacy'],
    [candidateDirectory, 'check']
  ];
  const results = {};
  const script = fileURLToPath(import.meta.url);
  // Give each variant and workload a fresh V8 call site, then rotate order.
  if (process.env.IS_KIT_BUNDLE_ONLY) process.exit(0);
  for (const name of Object.keys(workloads(baseline.runtime, 'legacy'))) {
    const measured = sets.map(() => []);
    let total;
    for (let batch = 0; batch < batches; batch++) {
      for (let position = 0; position < sets.length; position++) {
        const index = (batch + position) % sets.length;
        const { times, expected } = JSON.parse(
          execFileSync(
            process.execPath,
            [script, '--timing', ...sets[index], name],
            { encoding: 'utf8' }
          )
        );
        total ??= expected;
        assert.equal(expected, total);
        measured[index].push(...times);
      }
    }
    results[name] = measured.map((series) => {
      const sorted = series.sort((left, right) => left - right);
      return {
        median: +sorted[Math.floor(sorted.length / 2)].toFixed(2),
        min: +sorted[0].toFixed(2),
        max: +sorted.at(-1).toFixed(2)
      };
    });
  }
  console.log(
    JSON.stringify(
      { batches, samplesPerBatch, iterations, warmup, nsPerOperation: results },
      null,
      2
    )
  );
}
