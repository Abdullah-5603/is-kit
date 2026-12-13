import { and, safeParse, safeParseWith } from 'is-kit';
import type { Guard, ParseResult, Refine, Refinement } from 'is-kit';

export { and, safeParse, safeParseWith } from 'is-kit';

type Port = Pick<
  typeof import('is-kit'),
  'and' | 'safeParse' | 'safeParseWith'
>;
interface ValidatorPort {
  and: typeof and;
  safeParse: typeof safeParse;
  safeParseWith: typeof safeParseWith;
}

const identity = <T>(value: T): T => value;
const fromExports: ValidatorPort = { and, safeParse, safeParseWith };
export const forwarded: Port = identity(fromExports);
export const assignments: [typeof and, typeof safeParse, typeof safeParseWith] =
  [identity(and), identity(safeParse), identity(safeParseWith)];

export const compose =
  <A, B extends A, C extends B>(
    first: Refinement<A, B>,
    second: Refine<NoInfer<B>, C>
  ): Refinement<A, C> =>
  (value): value is C =>
    first(value) && second(value);

export function parseWith<T>(
  guard: Guard<T>
): (value: unknown) => ParseResult<T>;
export function parseWith<A, B extends A>(
  guard: Refine<A, B>
): (value: A) => ParseResult<B>;
export function parseWith(guard: (value: unknown) => boolean) {
  return (value: unknown) => safeParse(guard, value);
}

function parse<T>(guard: Guard<T>, value: unknown): ParseResult<T>;
function parse<A, B extends A>(guard: Refine<A, B>, value: A): ParseResult<B>;
function parse(
  fn: (value: unknown) => boolean,
  value: unknown
): ParseResult<unknown>;
function parse(fn: (value: unknown) => boolean, value: unknown) {
  return safeParse(fn, value);
}

export const localAnd: typeof and = compose; // legacy-only
export const localParser: typeof safeParseWith = parseWith; // legacy-only
export const localSafeParse: typeof safeParse = parse;

export const injected: Port = {
  and: compose, // legacy-only
  safeParseWith: parseWith, // legacy-only
  safeParse: parse
};

// Calling the real export in a newly written generic function still only
// advertises the generic's own Guard/Refinement signature.
function forwardAnd<A, B extends A, C extends B>(
  first: Refinement<A, B>,
  second: Refine<NoInfer<B>, C>
): Refinement<A, C> {
  return and<A, B, C>(first, second);
}
export const wrapped: ValidatorPort = {
  and: forwardAnd, // legacy-only
  safeParse,
  safeParseWith: parseWith // legacy-only
};
