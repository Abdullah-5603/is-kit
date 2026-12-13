import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const variant = process.argv[2];
const names = {
  and: 'andCheck',
  safeParse: 'safeParseCheck',
  safeParseWith: 'safeParseCheckWith'
};
const subpath = variant === 'subpath' && [
  await import('is-kit/check'),
  require('is-kit/check')
];
for (const [i, kit] of [await import('is-kit'), require('is-kit')].entries()) {
  const callback = Object.freeze((n) => n > 0);
  const descriptors = Object.getOwnPropertyDescriptors(callback);
  const check = kit.constraint(callback);
  assert.equal(check, callback);
  assert.deepEqual(Object.getOwnPropertyDescriptors(check), descriptors);
  assert.equal(check(0), false);
  assert.equal(check(1), true);
  if (variant === 'deferred') continue;

  const api = subpath?.[i] || kit.checks || kit;
  const [and, parse, withParse] = Object.entries(names).map(
    ([legacy, alias]) => {
      if (variant === 'named-two' && legacy === 'safeParseWith') {
        assert.equal(Object.hasOwn(kit, alias), false);
        return undefined;
      }
      const selected = variant.startsWith('named-') ? api[alias] : api[legacy];
      assert.equal(selected, kit[legacy]);
      return selected;
    }
  );

  const failure = new Error('propagate the original exception');
  let visits = 0;
  const nested = and(
    and(kit.isNumberPrimitive, check),
    kit.constraint((n) => {
      visits++;
      if (n === 2) throw failure;
      return n === 1;
    })
  );
  assert.deepEqual(
    Reflect.ownKeys(nested),
    Reflect.ownKeys(() => {})
  );
  const run = withParse ? withParse(nested) : (value) => parse(nested, value);
  assert.deepEqual(run('bad'), { valid: false });
  assert.deepEqual(parse(nested, -1), { valid: false });
  assert.equal(visits, 0);
  assert.deepEqual(run(1), { valid: true, value: 1 });
  assert.throws(
    () => run(2),
    (error) => error === failure
  );
  const input = Object.freeze({ p: 1 });
  const objectCheck = kit.constraint((value) => value === input);
  assert.equal(parse(objectCheck, input).value, input);
  assert.deepEqual(parse(objectCheck, {}), { valid: false });
}
console.log(`Runtime PASS ${variant} (ESM and CJS)`);
