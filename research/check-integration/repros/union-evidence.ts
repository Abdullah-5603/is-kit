import {
  and,
  constraint,
  isNumberPrimitive,
  isString,
  safeParse,
  safeParseWith
} from 'is-kit';
import type { Check, ParseResult } from 'is-kit';

const number = and(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);
const text = and(
  isString,
  constraint((s: string) => s.length > 0)
);
const either = Math.random() > 0.5 ? number : text;
const pass = constraint((_value: unknown) => true);

export const uncurried: ParseResult<number | string> = safeParse(either, 1);
export const curried = safeParseWith(either);
export const first = and(either, pass);
export const second = and(pass, either);
export const expectedSecond: Check<unknown, number | string> = second;
export const mixedFirst = and(Math.random() > 0.5 ? number : isString, pass);

// Control: the two callbacks already fit the single explicitly typed Check.
const widened: Check<unknown, number | string> = either;
export const typedUncurried: ParseResult<number | string> = safeParse(
  widened,
  1
);
export const typedCurried = safeParseWith(widened);
export const typedSecond: Check<unknown, number | string> = and(pass, widened);
