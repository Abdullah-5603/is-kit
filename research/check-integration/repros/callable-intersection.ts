import {
  and,
  constraint,
  isNumberPrimitive,
  safeParse,
  safeParseWith
} from 'is-kit';

// Object.assign's return type retains the source's callable type, even though
// JavaScript copies enumerable properties and retains the target's call behavior.
const ordinary = (_value: unknown): boolean => true;
const positive = and(
  isNumberPrimitive,
  constraint((value: number) => value > 0)
);

const legacy = safeParse(Object.assign(ordinary, isNumberPrimitive), 'legacy');
const check = safeParseWith(Object.assign(ordinary, positive))('check');
if (legacy.valid && check.valid) {
  const values: number[] = [legacy.value, check.value];
  console.log(values); // ['legacy', 'check']
}
