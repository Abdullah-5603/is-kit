import type { Check, Guard, ParseResult, Refine } from 'is-kit';

type LegacyCurried = {
  <T>(guard: Guard<T>): (value: unknown) => ParseResult<T>;
  <A, B extends A>(refine: Refine<A, B>): (value: A) => ParseResult<B>;
};
type CheckCurried = <A, B extends A>(
  check: Check<A, B>
) => (value: A) => ParseResult<B>;

declare const oldParser: LegacyCurried;
declare const first: CheckCurried & LegacyCurried;
declare const last: LegacyCurried & CheckCurried;
declare const check: Check<unknown, number>;
declare const guard: Guard<number>;

const one: () => ParseResult<number> = () => first(check)(1);
const two: () => ParseResult<number> = () => last(check)(1);

const oldFromFirst: LegacyCurried = first;
const oldFromLast: LegacyCurried = last;
// @ts-expect-error Moving the new overload first does not grant Check support.
const firstFromOld: typeof first = oldParser;
// @ts-expect-error Moving it last does not grant Check support either.
const lastFromOld: typeof last = oldParser;

type Success<C> =
  C extends Check<never, infer B> ? B : C extends Guard<infer T> ? T : never;
type Domain<C> = C extends (value: infer A) => boolean ? A : never;
type ConditionalCurried = <C extends Guard<unknown> | Check<unknown, unknown>>(
  callback: C
) => (value: Domain<C>) => ParseResult<Success<C>>;
declare const conditional: ConditionalCurried;
const three: () => ParseResult<number> = () => conditional(check)(1);
const four: () => ParseResult<number> = () => conditional(guard)(1);
// TypeScript accepts this generic assignment. The dedicated runtime witness
// shows why accepting the assignment is insufficient evidence of soundness.
const conditionalFromOld: ConditionalCurried = oldParser;
const plain = (_value: unknown): boolean => true;
// @ts-expect-error The conditional input constraint still excludes bare booleans.
conditional(plain);

// Smaller model of uncurried parsing: the old fallback can establish unknown,
// so it cannot soundly satisfy a new overload promising a number.
type OldBoolean = (
  callback: (value: unknown) => boolean,
  input: unknown
) => ParseResult<unknown>;
type TypedBoolean = (
  callback: Check<unknown, number>,
  input: unknown
) => ParseResult<number>;
declare const fallback: OldBoolean;
// @ts-expect-error The input was already callable, but the result is stronger.
const fallbackIsTyped: TypedBoolean = fallback;
