import { constraint, isNumberPrimitive, isString } from 'is-kit';
import { andCheck, safeParseCheck } from 'check-operations';
import type { Check, Guard, GuardedOf, ParseResult, Refine } from 'is-kit';

type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
declare function exact<A, B>(
  ...args: Same<A, B> extends true ? [] : [never]
): void;

const positive = constraint((n: number) => n > 0);
const finite = constraint((n: number) => Number.isFinite(n));
const broad = constraint((x: unknown) => x !== null);
const one: Refine<number, 1> = (n): n is 1 => n === 1;
const first = andCheck(isNumberPrimitive, positive);
const second = andCheck(first, one);
const nested = andCheck(andCheck(second, finite), broad);
const disjoint = andCheck(second, isString);
const onlyPositiveNumbers = andCheck(positive, one);
const contextual = andCheck(first, (n): n is 1 => n === 1);

exact<typeof positive, Check<number, number>>();
exact<typeof first, Check<unknown, number>>();
exact<typeof nested, Check<unknown, 1>>();
exact<typeof disjoint, Check<unknown, never>>();
exact<typeof onlyPositiveNumbers, Check<number, 1>>();
exact<typeof contextual, Check<unknown, 1>>();
exact<GuardedOf<typeof nested>, never>();

declare let input: number | string;
if (nested(input)) {
  exact<typeof input, number | string>();
} else {
  exact<typeof input, number | string>();
}
const parsed = safeParseCheck(nested, input);
if (parsed.valid) {
  exact<typeof parsed.value, 1>();
  exact<typeof input, number | string>();
} else {
  exact<typeof input, number | string>();
  // @ts-expect-error No evidence on failure.
  void parsed.value;
}

const explicit = andCheck<unknown, number, 1>(second, one);
exact<typeof explicit, Check<unknown, 1>>();
exact<typeof parsed, ParseResult<1>>();
const explicitParse = safeParseCheck<number, number>(positive, 1);
exact<typeof explicitParse, ParseResult<number>>();

const plain = (_x: unknown): boolean => true;
// @ts-expect-error A Check does not become a type predicate.
const guard: Guard<1> = nested;
// @ts-expect-error An ordinary boolean does not supply evidence.
const evidence: Check<unknown, 1> = plain;
// @ts-expect-error An ordinary boolean is not a Check operand.
andCheck(first, plain);
// @ts-expect-error An ordinary boolean is not a Check operand.
andCheck(plain, positive);
// @ts-expect-error A plain callback cannot produce typed parse success.
const fabricated: ParseResult<number> = safeParseCheck(plain, 1);
// @ts-expect-error constraint only records its input bound.
const invented: Check<unknown, number> = constraint(plain);
// @ts-expect-error A narrower check cannot be used at a wider domain.
const widened: Check<unknown, number> = positive;
// @ts-expect-error Checking the value does not widen the callback domain.
safeParseCheck(positive, input);
const onlyOne = constraint((n: 1) => n === 1);
// @ts-expect-error A narrower second callback cannot accept all numbers.
andCheck(first, onlyOne);
// @ts-expect-error The numeric stage cannot accept a string.
andCheck(isString, positive);
// @ts-expect-error Explicit generics cannot widen the input domain.
safeParseCheck<unknown, number>(positive, 'wrong');
// @ts-expect-error Explicit generics cannot invent a narrower output.
safeParseCheck<number, 1>(positive, 2);
