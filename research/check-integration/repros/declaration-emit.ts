import { and, constraint, isNumberPrimitive, safeParseWith } from 'is-kit';
import type { Check } from 'is-kit';

const positive = and(
  isNumberPrimitive,
  constraint((value: number) => value > 0)
);
const withLabel = <F extends (value: never) => boolean>(fn: F) =>
  Object.assign(fn, { label: 'positive' });

// Direct exports emit successfully.
export const direct = positive;
export const parser = safeParseWith(positive);
// This attaches a property to the original callable and preserves its behavior.
export const inferred = withLabel(positive);
// Naming the same public type explicitly makes declaration emission work.
export const annotated: Check<unknown, number> & { label: string } =
  withLabel(positive);
