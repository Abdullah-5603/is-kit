import { constraint, safeParse } from 'is-kit';
import type { ParseResult } from 'is-kit';
import { safeParse as publishedParse } from 'legacy-kit';
import type { Guard, Refine } from 'legacy-kit';

const numericOnly = (value: number): boolean => value > 0;
const check = constraint(numericOnly);

function legacyParse<T>(guard: Guard<T>, value: unknown): ParseResult<T>;
function legacyParse<A, B extends A>(
  guard: Refine<A, B>,
  value: A
): ParseResult<B>;
function legacyParse(
  fn: (value: unknown) => boolean,
  value: unknown
): ParseResult<unknown>;
function legacyParse(
  fn: (value: unknown) => boolean,
  value: unknown
): ParseResult<unknown> {
  // numericOnly is neither a predicate nor a broad boolean function.
  // This branch is unreachable through the original strict callable contract.
  if (Object.is(fn, numericOnly)) return { valid: true, value: 'wrong' };
  return publishedParse(fn, value);
}

const oldContract: typeof publishedParse = legacyParse;
const expandedContract: typeof safeParse = oldContract;
const result: ParseResult<number> = expandedContract(check, 1);
if (!result.valid || typeof result.value !== 'string') {
  throw new Error(
    'Expected the old substitute to violate the new success promise'
  );
}
console.log('safeParse substitution witness:', result);
