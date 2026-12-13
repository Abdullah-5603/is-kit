import {
  and,
  constraint,
  isNumberPrimitive,
  safeParse,
  safeParseWith
} from 'is-kit';
import type { Check, Guard, ParseResult } from 'is-kit';

const numeric = constraint((x: number) => x > 0);
const manual = constraint((x: unknown) => isNumberPrimitive(x) && numeric(x));
declare let input: number | string;
if (!manual(input)) {
  // @ts-expect-error The original is still number | string after failure.
  input.toUpperCase();
}
const broad: Check<unknown, unknown> = manual;
const untyped: ParseResult<unknown> = safeParse(broad, input);
// @ts-expect-error Broad boolean fallback carries no Check evidence.
const typed: ParseResult<number> = safeParse(broad, input);
// @ts-expect-error A number-only check does not reach the broad fallback.
safeParse(numeric, 1);
// @ts-expect-error Legacy composition still needs a predicate.
and(isNumberPrimitive, numeric);
// @ts-expect-error Legacy currying still needs a predicate.
safeParseWith(broad);
// @ts-expect-error A direct Check has no predicate signature.
const guard: Guard<number> = numeric;
