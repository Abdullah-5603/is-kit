import { constraint, isNumberPrimitive } from 'is-kit';
import { andCheck, safeParseCheckWith } from 'check-operations';
import type { ParseResult } from 'is-kit';

const positive = constraint((n: number) => n > 0);
const parseNumber: (value: number) => ParseResult<number> =
  safeParseCheckWith(positive);
const parseAny: (value: unknown) => ParseResult<number> = safeParseCheckWith(
  andCheck(isNumberPrimitive, positive)
);
parseNumber(1);
parseAny('a');
safeParseCheckWith<number, number>(positive)(1);
// @ts-expect-error Currying preserves the input domain.
parseNumber('a');
// @ts-expect-error The parser cannot be substituted at a wider input domain.
const unsafe: (value: unknown) => ParseResult<number> =
  safeParseCheckWith(positive);
// @ts-expect-error Ordinary boolean callbacks cannot supply evidence.
safeParseCheckWith((_x: unknown): boolean => true);
