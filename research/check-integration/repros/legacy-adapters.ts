import { and, safeParse } from 'is-kit';
import type { Guard, ParseResult, Refine, Refinement } from 'is-kit';

// Guard/refinement-only adapter, using the published v1.17.2 overloads.
function parseWith<T>(guard: Guard<T>): (value: unknown) => ParseResult<T>;
function parseWith<A, B extends A>(
  guard: Refine<A, B>
): (value: A) => ParseResult<B>;
function parseWith(guard: (value: unknown) => boolean) {
  return (value: unknown) => safeParse(guard, value);
}

function parse<T>(guard: Guard<T>, value: unknown): ParseResult<T>;
function parse<A, B extends A>(guard: Refine<A, B>, value: A): ParseResult<B>;
function parse(
  guard: (value: unknown) => boolean,
  value: unknown
): ParseResult<unknown>;
function parse(guard: (value: unknown) => boolean, value: unknown) {
  return safeParse(guard, value);
}

const compose =
  <A, B extends A, C extends B>(
    first: Refinement<A, B>,
    second: Refine<NoInfer<B>, C>
  ): Refinement<A, C> =>
  (value): value is C =>
    first(value) && second(value);

export const injected: Pick<
  typeof import('is-kit'),
  'safeParseWith' | 'and' | 'safeParse'
> = {
  safeParseWith: parseWith,
  and: compose,
  safeParse: parse
};
