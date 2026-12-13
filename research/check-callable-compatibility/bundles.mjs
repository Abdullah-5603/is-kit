import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const [projects, rolldownEntry] = process.argv
  .slice(2)
  .map((arg) => resolve(arg));
const { rolldown } = await import(pathToFileURL(rolldownEntry).href);
const variants = [
  'published',
  'candidate',
  'named-two',
  'named-three',
  'object',
  'subpath',
  'deferred'
];
const guard = "export { isNumberPrimitive as run } from 'is-kit';";
const guardParse = `
  import { and, isNumberPrimitive, predicateToRefine, safeParse } from 'is-kit';
  const check = and(isNumberPrimitive, predicateToRefine(n => n > 0));
  export const run = value => safeParse(check, value);
`;
const all = "export * from 'is-kit';";
const root = "import { constraint, isNumberPrimitive } from 'is-kit';";
const operations = {
  candidate: "import { and, safeParse, safeParseWith } from 'is-kit';",
  'named-two':
    "import { andCheck as and, safeParseCheck as safeParse } from 'is-kit';",
  'named-three':
    "import { andCheck as and, safeParseCheck as safeParse, safeParseCheckWith as safeParseWith } from 'is-kit';",
  object: "import { checks } from 'is-kit';",
  subpath: "import { and, safeParse, safeParseWith } from 'is-kit/check';"
};

async function size(variant, code) {
  const dist = join(projects, variant, 'node_modules', 'is-kit', 'dist');
  const bundle = await rolldown({
    input: 'fixture.mjs',
    platform: 'neutral',
    transform: { target: 'es2022' },
    plugins: [
      {
        name: 'fixture',
        resolveId(id) {
          if (id === 'fixture.mjs') return '\0fixture.mjs';
          if (id === 'is-kit') return join(dist, 'index.mjs');
          if (id === 'is-kit/check') return join(dist, 'check.mjs');
        },
        load(id) {
          if (id === '\0fixture.mjs') return code;
        }
      }
    ]
  });
  try {
    const {
      output: [chunk]
    } = await bundle.generate({
      format: 'esm',
      minify: true,
      comments: false
    });
    return `${Buffer.byteLength(chunk.code)} / ${gzipSync(chunk.code, { level: 9 }).length}`;
  } finally {
    await bundle.close();
  }
}

for (const variant of variants) {
  const fixtures = { guard, guardParse, all };
  if (operations[variant]) {
    const op = variant === 'object' ? 'checks.' : '';
    const check = `${root}
      ${operations[variant]}
      const check = ${op}and(isNumberPrimitive, constraint(n => n > 0));
    `;
    fixtures.checkParse = `${check}export const run = x => ${op}safeParse(check, x);`;
    if (variant !== 'named-two') {
      fixtures.curried = `${check}export const run = ${op}safeParseWith(check);`;
    }
    if (variant === 'object') {
      fixtures.dynamicObject = `${check}export const run = x => checks.safeParse(check, x);
         export const select = key => checks[key];`;
    }
  }
  if (variant === 'subpath')
    fixtures.all += " export * as checks from 'is-kit/check';";
  const results = {};
  for (const [fixture, code] of Object.entries(fixtures)) {
    results[fixture] = await size(variant, code);
  }
  console.log(variant, JSON.stringify(results));
}
