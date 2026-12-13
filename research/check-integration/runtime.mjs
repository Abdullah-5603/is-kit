import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

// Run this file from a consumer directory containing an installed tarball.
const esm = await import('is-kit');
const cjs = createRequire(import.meta.url)('is-kit');
const checkExpected = process.argv.includes('--check');

function verifyResult(result, input, valid, parses) {
  if (!parses) {
    assert.equal(result, valid);
    return;
  }
  assert.deepEqual(
    result,
    valid ? { valid: true, value: input } : { valid: false }
  );
  assert.deepEqual(
    Reflect.ownKeys(result),
    valid ? ['valid', 'value'] : ['valid']
  );
  if (valid) assert.equal(result.value, input);
}

function createComposition(kit, input, stages, nested) {
  const calls = [];
  let decisions = [];
  const stage = (index, marked) => {
    const callback = Object.freeze((value) => {
      assert.equal(value, input);
      calls.push(index);
      const decision = decisions[index];
      if (typeof decision !== 'boolean') throw decision;
      return decision;
    });
    const descriptors = Object.getOwnPropertyDescriptors(callback);
    const validator = marked ? kit.constraint(callback) : callback;
    assert.equal(validator, callback);
    assert.deepEqual(Object.getOwnPropertyDescriptors(validator), descriptors);
    return validator;
  };
  const binary = kit.and(stage(0, stages[0]), stage(1, stages[1]));
  const validator = nested ? kit.and(binary, stage(2, false)) : binary;
  assert.deepEqual(Object.getOwnPropertySymbols(validator), []);
  return {
    calls,
    validator,
    setDecisions(next) {
      decisions = next;
    }
  };
}

function exerciseInvocation(
  invoke,
  parses,
  input,
  length,
  { calls, setDecisions }
) {
  for (const decisions of [
    [true, true, true],
    [false, true, true],
    [true, false, true],
    [true, true, false],
    [true, true, true]
  ]) {
    setDecisions(decisions);
    const failure = decisions.slice(0, length).indexOf(false);
    const valid = failure === -1;
    verifyResult(invoke(input), input, valid, parses);
    assert.deepEqual(
      calls.splice(0),
      Array.from({ length: valid ? length : failure + 1 }, (_, index) => index)
    );
  }
  for (const thrown of [
    new Error('test Error'),
    Object.freeze({ reason: 'test non-Error' }),
    'primitive',
    undefined
  ]) {
    for (let index = 0; index < length; index++) {
      const decisions = [true, true, true];
      decisions[index] = thrown;
      setDecisions(decisions);
      let caught = false;
      try {
        invoke(input);
      } catch (value) {
        caught = true;
        assert.equal(value, thrown);
      }
      assert.equal(caught, true);
      assert.deepEqual(
        calls.splice(0),
        Array.from({ length: index + 1 }, (_, stage) => stage)
      );
    }
  }
}

function verifyStandalone({ constraint, safeParse, safeParseWith }, input) {
  let invocations = 0;
  const checked = constraint((value) => {
    invocations++;
    return value === input;
  });
  const parse = safeParseWith(checked);
  assert.equal(invocations, 0);
  for (const invoke of [(value) => safeParse(checked, value), parse]) {
    assert.equal(invoke(input).value, input);
    assert.deepEqual(invoke(null), { valid: false });
  }
  assert.equal(invocations, 4);
}

function verify(kit) {
  const {
    constraint,
    isNumberPrimitive,
    safeParse,
    safeParseWith,
    toStandardSchema
  } = kit;
  const input = Object.freeze({ nested: Object.freeze({ value: 1 }) });
  assert.equal(typeof constraint, checkExpected ? 'function' : 'undefined');
  assert.equal('checkOutput' in kit, false);

  const combinations = checkExpected
    ? [
        [false, false],
        [false, true],
        [true, false],
        [true, true]
      ]
    : [[false, false]];
  for (const stages of combinations) {
    for (const nested of [false, true]) {
      const composition = createComposition(kit, input, stages, nested);
      const { calls, validator } = composition;
      const curried = safeParseWith(validator);
      assert.deepEqual(calls, []);
      const length = nested ? 3 : 2;
      exerciseInvocation(validator, false, input, length, composition);
      exerciseInvocation(
        (value) => safeParse(validator, value),
        true,
        input,
        length,
        composition
      );
      exerciseInvocation(curried, true, input, length, composition);
    }
  }

  if (checkExpected) verifyStandalone(kit, input);

  const standard = toStandardSchema(isNumberPrimitive)['~standard'];
  assert.equal(standard.version, 1);
  assert.equal(standard.vendor, 'is-kit');
  assert.deepEqual(standard.validate(0), { value: 0 });
  assert.deepEqual(standard.validate('0'), {
    issues: [{ message: 'Invalid value' }]
  });
}

verify(esm);
verify(cjs);
assert.deepEqual(Object.keys(esm).sort(), Object.keys(cjs).sort());
console.log('Packed ESM/CJS runtime contracts verified.');
