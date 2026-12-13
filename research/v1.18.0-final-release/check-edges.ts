import {
  and,
  constraint,
  equals,
  isNumberPrimitive,
  isString,
  safeParse,
  safeParseWith
} from 'is-kit';
import type { Check, Refine, ParseResult } from 'is-kit';

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
declare function exact<A, B>(
  ...args: Equal<A, B> extends true ? [] : [never]
): void;

const yes = constraint((_: unknown) => true);
const numeric = and(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);
const text = and(
  isString,
  constraint((s: string) => s.length > 0)
);
declare const flag: boolean;
declare let input: string | number | null;
const selected = flag ? numeric : text;
const next = flag ? equals(1) : equals('a');
const result = safeParse(and(selected, next), input);
exact<typeof result, ParseResult<1 | 'a'>>();
if (result.valid) exact<typeof input, string | number | null>();
else exact<typeof input, string | number | null>();

const outputMayBeOutside = constraint(
  (n: number | string) => typeof n === 'string'
);
const finite = and(numeric, outputMayBeOutside);
exact<typeof finite, Check<unknown, number>>();
const afterNever = and(
  and(numeric, isString),
  constraint((value: Date) => value.getTime() > 0)
);
exact<typeof afterNever, Check<unknown, never>>();

const erased: (value: unknown) => boolean = numeric;
exact<ReturnType<typeof erased>, boolean>();
// @ts-expect-error a boolean callable does not carry evidence
const fabricated: Check<unknown, number> = erased;
// @ts-expect-error a Guard does not carry Check evidence
const marked: Check<unknown, number> = isNumberPrimitive;
const explicitlyMarked = constraint(isNumberPrimitive);
exact<typeof explicitlyMarked, Check<unknown, unknown>>();
// @ts-expect-error selecting a generic cannot invent evidence
safeParse<unknown, 1>(numeric, input);
const numberOnly = constraint((n: number) => n > 0);
const stringOnly = constraint((s: string) => s.length > 0);
// @ts-expect-error a number-domain condition cannot accept string successes
and<unknown, string, number>(text, numberOnly);
// @ts-expect-error a callback requiring strings cannot accept all unknown input
and<unknown, unknown, string>(yes, stringOnly);
// @ts-expect-error input type cannot be broadened
const widened: Check<unknown, number> = constraint((n: number) => n > 0);
const narrowed: Check<number, unknown & number> = numeric;
const widenedResult: Check<unknown, unknown> = numeric;
// @ts-expect-error output type cannot be narrowed
const tooNarrow: Check<unknown, 1> = numeric;
const fromNull = and(selected, equals(null));
exact<typeof fromNull, Check<unknown, never>>();
const broadBoolean = safeParse((_value: unknown): boolean => true, input);
exact<typeof broadBoolean, ParseResult<unknown>>();

type Data = { kind: 'text'; text: string } | { kind: 'count'; count: number };
type Count = Extract<Data, { kind: 'count' }>;
const isCount: Refine<Data, Count> = (x): x is Count => x.kind === 'count';
const checkCount = constraint((x: Count) => x.count > 0);
const overlap = flag ? and(isCount, checkCount) : isCount;
const p = safeParseWith(and(overlap, yes));
exact<typeof p, (value: Data) => ParseResult<Count>>();
// @ts-expect-error Type-only private marker is not a public export
import type { checkOutput } from 'is-kit';
