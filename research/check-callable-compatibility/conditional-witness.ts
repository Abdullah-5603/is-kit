import { and, constraint, isNumberPrimitive } from 'is-kit';
import type { Check, Guard, ParseResult, Refine } from 'is-kit';
import { safeParse as publishedParse } from 'legacy-kit';

const check = and(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);
function legacyWith<T>(guard: Guard<T>): (value: unknown) => ParseResult<T>;
function legacyWith<A, B extends A>(
  guard: Refine<A, B>
): (value: A) => ParseResult<B>;
function legacyWith(
  guard: (value: unknown) => boolean
): (value: unknown) => ParseResult<unknown> {
  if (Object.is(guard, check)) return () => ({ valid: true, value: 'wrong' });
  return (value) => publishedParse(guard, value);
}

type Success<C> =
  C extends Check<never, infer B> ? B : C extends Guard<infer T> ? T : never;
type Domain<C> = C extends (value: infer A) => boolean ? A : never;
type ConditionalCurried = <C extends Guard<unknown> | Check<unknown, unknown>>(
  callback: C
) => (value: Domain<C>) => ParseResult<Success<C>>;

const accepted: ConditionalCurried = legacyWith;
const result: ParseResult<number> = accepted(check)(1);
if (!result.valid || typeof result.value !== 'string') {
  throw new Error(
    'Expected the old substitute to violate the conditional success promise'
  );
}
console.log('Conditional parser substitution witness:', result);
