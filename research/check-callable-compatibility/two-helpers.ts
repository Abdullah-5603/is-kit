import { constraint, isNumberPrimitive, safeParseWith } from 'is-kit';
import { andCheck, safeParseCheck } from 'is-kit';
import type { ParseResult } from 'is-kit';

const positiveNumber = andCheck(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);
const parse = (input: unknown) => safeParseCheck(positiveNumber, input);
const result: ParseResult<number> = parse('not a number');
const positive = constraint((n: number) => n > 0);
const parseKnown = (input: number) => safeParseCheck(positive, input);
// @ts-expect-error A hand-curried parser has the same declared input domain.
parseKnown('wrong');
// @ts-expect-error An inferred predicate-free Check does not fit the old curried parser.
safeParseWith(positiveNumber);
