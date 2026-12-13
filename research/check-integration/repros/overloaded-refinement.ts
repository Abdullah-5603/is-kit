import { and, constraint, isNumberPrimitive } from 'is-kit';
import type { Check, Refinement } from 'is-kit';

function selected(value: number): value is 1;
function selected(value: unknown): value is 1 | 'other';
function selected(value: unknown) {
  return value === 1 || value === 'other';
}

const positive = and(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);
const composed = and(positive, selected);
export const expected: Check<unknown, 1> = composed;

const numericOverload: Refinement<number, 1> = selected;
export const explicit: Check<unknown, 1> = and(positive, numericOverload);
