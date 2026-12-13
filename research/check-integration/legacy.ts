import {
  and,
  assert,
  equals,
  isNumberPrimitive,
  isString,
  predicateToRefine,
  safeParse,
  safeParseWith,
  toStandardSchema
} from 'is-kit';
import type { Guard, ParseResult, Refine, Refinement } from 'is-kit';

type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
declare function exact<A, B>(
  ...args: Same<A, B> extends true ? [] : [never]
): void;

type Input = { kind: 'value'; value: number } | { kind: 'skip' };
type Value = Extract<Input, { kind: 'value' }>;
type Zero = Value & { value: 0 };
const isValue: Refine<Input, Value> = (x): x is Value => x.kind === 'value';
const isZero: Refinement<Value, Zero> = (x): x is Zero => x.value === 0;
const explicit = and<Input, Value, Zero>(isValue, isZero);
const contextual = and(isNumberPrimitive, (n): n is 1 => n === 1);
const binary = and<number, 1>(isNumberPrimitive, equals(1));
const parse = safeParseWith<Input, Zero>(explicit);
declare let input: Input;
const parsed = safeParse<Input, Zero>(explicit, input);
const guardParsed = safeParse<string>(isString, input);
const guardParser = safeParseWith<string>(isString);
const bool = safeParse((_: unknown): boolean => true, input);
const schema = toStandardSchema(binary);

exact<typeof explicit, Refinement<Input, Zero>>();
exact<typeof contextual, Guard<1>>();
exact<typeof binary, Guard<1>>();
exact<typeof parsed, ParseResult<Zero>>();
exact<typeof guardParsed, ParseResult<string>>();
exact<typeof guardParser, (value: unknown) => ParseResult<string>>();
exact<typeof parse, (value: Input) => ParseResult<Zero>>();
exact<typeof bool, ParseResult<unknown>>();
exact<ReturnType<typeof and>, Refinement<unknown, unknown>>();
exact<
  Parameters<typeof and>,
  [
    precondition: Refinement<unknown, unknown>,
    condition: Refine<unknown, unknown>
  ]
>();
exact<ReturnType<typeof safeParse>, ParseResult<unknown>>();
exact<
  Parameters<typeof safeParse>,
  [fn: (value: unknown) => boolean, value: unknown]
>();
exact<
  ReturnType<typeof safeParseWith>,
  (value: unknown) => ParseResult<unknown>
>();
exact<Parameters<typeof safeParseWith>, [refine: Refine<unknown, unknown>]>();
exact<
  ReturnType<(typeof schema)['~standard']['validate']>,
  | { readonly value: 1; readonly issues?: undefined }
  | { readonly issues: readonly { readonly message: string }[] }
>();

if (isValue(input)) {
  exact<typeof input, Value>();
} else {
  exact<typeof input, { kind: 'skip' }>();
}
const passes = predicateToRefine<number>((n) => n > 0);
exact<typeof passes, Refine<number, number>>();
assert(isValue, input);
exact<typeof input, Value>();
