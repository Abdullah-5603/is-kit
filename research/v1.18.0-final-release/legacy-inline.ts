import {
  and,
  safeParse,
  safeParseWith,
  isString,
  isNumberPrimitive
} from 'is-kit';
import type { Guard, ParseResult } from 'is-kit';
const first = and(
  (x) => typeof x === 'string',
  (x) => x === 'foo'
);
const direct: Guard<'foo'> = first;
const other = and(isNumberPrimitive, (n) => n === 7);
const acceptSeven: Guard<7> = other;
const parsed: ParseResult<string> = safeParse((x) => typeof x === 'string', 7);
const withParser: (value: unknown) => ParseResult<string> = safeParseWith(
  (x) => typeof x === 'string'
);
const precise: ParseResult<'foo'> = safeParse((x) => x === 'foo', 7);
const again: Guard<'foo'> = and(isString, (x) => x === 'foo');
