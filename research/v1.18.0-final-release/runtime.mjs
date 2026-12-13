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

function verifyLegacyValidation(kit) {
  const {
    and,
    arrayOf,
    define,
    discriminatedUnion,
    equals,
    isNumber,
    isNumberPrimitive,
    isString,
    lazy,
    mapOf,
    oneOfValues,
    recordOf,
    safeParse,
    safeParseWith,
    setOf,
    struct,
    tupleOf
  } = kit;

  // Mirror the observable coercion of JavaScript callers.
  for (const result of [0, '', null, undefined, 'truthy', [], {}]) {
    const callback = () => result;
    const input = Object.freeze({});
    assert.equal(define(callback)(input), Boolean(result));
    assert.equal(and(() => true, callback)(input), Boolean(result));
    verifyResult(safeParse(callback, input), input, Boolean(result), true);
    verifyResult(safeParseWith(callback)(input), input, Boolean(result), true);
  }

  for (const value of [
    0,
    -0,
    0.25,
    2 ** 53,
    NaN,
    Infinity,
    -Infinity,
    '2',
    null,
    2n
  ]) {
    assert.equal(isNumberPrimitive(value), typeof value === 'number');
    assert.equal(isNumber(value), Number.isFinite(value));
  }
  assert.equal(equals(-0)(0), false);
  assert.equal(equals(NaN)(NaN), true);
  assert.equal(oneOfValues(-0, NaN)(0), false);
  assert.equal(oneOfValues(-0, NaN)(NaN), true);

  const shape = struct(
    { name: isString, scores: arrayOf(isNumber) },
    { exact: true }
  );
  const input = { name: 'Ada', scores: [1, -0, 3.5] };
  verifyResult(safeParseWith(shape)(input), input, true, true);
  assert.equal(shape({ ...input, unexpected: true }), false);
  assert.equal(shape({ ...input, scores: [1, NaN] }), false);
  assert.equal(shape(Object.create({ name: 'Ada', scores: [] })), false);
  assert.equal(tupleOf(isString, isNumber)(['a', 1]), true);
  assert.equal(tupleOf(isString, isNumber)(['a', 1, 2]), false);
  assert.equal(recordOf(isString, isNumber)({ Ada: 1 }), true);
  assert.equal(recordOf(isString, isNumber)({ Ada: '1' }), false);
  assert.equal(mapOf(isString, isNumber)(new Map([['Ada', 1]])), true);
  assert.equal(mapOf(isString, isNumber)(new Map([[1, 'Ada']])), false);
  assert.equal(setOf(isNumber)(new Set([1, 2])), true);
  assert.equal(setOf(isNumber)(new Set([1, '2'])), false);

  let builds = 0;
  const tree = lazy(() => {
    builds++;
    return struct({ name: isString, children: arrayOf(tree) });
  });
  const goodTree = { name: 'root', children: [{ name: 'leaf', children: [] }] };
  const badTree = { name: 'root', children: [{ name: false, children: [] }] };
  assert.equal(builds, 0);
  assert.equal(tree(goodTree), true);
  assert.equal(tree(badTree), false);
  assert.equal(builds, 1);

  const calls = [];
  const event = discriminatedUnion()('kind', ['click', 'scroll'], {
    click(value) {
      calls.push('click');
      return isNumber(value.x);
    },
    scroll(value) {
      calls.push('scroll');
      return isNumber(value.delta);
    }
  });
  const click = { kind: 'click', x: 5 };
  verifyResult(safeParse(event, click), click, true, true);
  assert.equal(event({ kind: 'scroll', delta: false }), false);
  assert.equal(event({ kind: 'other' }), false);
  assert.equal(event(Object.create({ kind: 'click', x: 5 })), false);
  assert.deepEqual(calls, ['click', 'scroll']);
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
  verifyLegacyValidation(kit);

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
