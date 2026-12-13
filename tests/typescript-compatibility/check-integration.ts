import {
  and,
  andAll,
  arrayOf,
  assert,
  constraint,
  equals,
  equalsBy,
  everyArrayValue,
  guardIn,
  isNumberPrimitive,
  isString,
  lazy,
  mapOf,
  nonEmptyArrayOf,
  nonNull,
  not,
  nullable,
  nullish,
  oneOf,
  optional,
  optionalKey,
  or,
  predicateToRefine,
  recordOf,
  refineDefinedKey,
  refineIndex,
  refineKey,
  required,
  safeJsonParse,
  safeParse,
  safeParseWith,
  setOf,
  struct,
  toBooleanPredicates,
  toStandardSchema,
  tupleOf,
  typedStruct
} from 'is-kit';
import type {
  Check,
  Guard,
  GuardedOf,
  ParseResult,
  Refine,
  Refinement
} from 'is-kit';

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
declare function exact<A, B>(
  ...args: Equal<A, B> extends true ? [] : [never]
): void;

type Event =
  | { readonly kind: 'reading'; readonly value: number; readonly note?: string }
  | { readonly kind: 'message'; readonly value: string }
  | null
  | undefined;
type Reading = Extract<Event, { kind: 'reading' }>;
type Annotated = Reading & { readonly note: string };

const isReading: Refinement<Event, Reading> = (event): event is Reading =>
  event?.kind === 'reading';
const hasNote: Refine<Reading, Annotated> = (event): event is Annotated =>
  typeof event.note === 'string';
const withPositiveValue = constraint((reading: Reading) => reading.value > 0);
const withSmallValue = constraint((reading: Reading) => reading.value < 100);
const broadCheck = constraint((_value: unknown) => true);

const legacy = and(isReading, hasNote);
const guardCheck = and(isReading, withPositiveValue);
const checkGuard = and(guardCheck, hasNote);
const checkCheck = and(guardCheck, withSmallValue);
const deep = and(
  and(and(and(checkCheck, hasNote), broadCheck), withSmallValue),
  withPositiveValue
);
exact<typeof legacy, Refinement<Event, Annotated>>();
exact<typeof guardCheck, Check<Event, Reading>>();
exact<typeof checkGuard, Check<Event, Annotated>>();
exact<typeof checkCheck, Check<Event, Reading>>();
exact<typeof deep, Check<Event, Annotated>>();

declare let event: Event;
if (legacy(event)) {
  exact<typeof event, Annotated>();
}
if (checkGuard(event)) {
  exact<typeof event, Event>();
} else {
  exact<typeof event, Event>();
}
const parsed = safeParse(checkGuard, event);
if (parsed.valid) {
  exact<typeof parsed.value, Annotated>();
  // @ts-expect-error Successful evidence preserves readonly fields.
  parsed.value.value = 4;
} else {
  exact<typeof event, Event>();
  // @ts-expect-error Failure carries no evidence.
  void parsed.value;
}

const legacyParser = safeParseWith(legacy);
const parseGuardCheck = safeParseWith(guardCheck);
const parseCheckGuard = safeParseWith(checkGuard);
const parseCheckCheck = safeParseWith(checkCheck);
exact<typeof legacyParser, (value: Event) => ParseResult<Annotated>>();
exact<typeof parseGuardCheck, (value: Event) => ParseResult<Reading>>();
exact<typeof parseCheckGuard, (value: Event) => ParseResult<Annotated>>();
exact<typeof parseCheckCheck, (value: Event) => ParseResult<Reading>>();
exact<
  typeof safeParse<Event, Annotated>,
  {
    (check: Check<Event, Annotated>, value: Event): ParseResult<Annotated>;
    (refine: Refine<Event, Annotated>, value: Event): ParseResult<Annotated>;
  }
>();
declare const other: { kind: 'other' };
// @ts-expect-error The value cannot widen the Check's domain.
safeParse(guardCheck, other);
// @ts-expect-error A reusable parser preserves the domain.
parseCheckGuard(other);
// @ts-expect-error A parser taking Event cannot accept unknown inputs.
const widened: (value: unknown) => ParseResult<Reading> = parseGuardCheck;
// @ts-expect-error The composed Check cannot accept all unknown inputs.
const widenedCheck: Check<unknown, Reading> = guardCheck;
const widenedEvidence: Check<Event, Event> = guardCheck;
void widenedEvidence;

const needsNote = constraint((reading: Annotated) => reading.note.length > 0);
// @ts-expect-error A Guard/Refinement first stage does not establish a note.
and(isReading, needsNote);
// @ts-expect-error A Check first stage does not establish a note.
and(guardCheck, needsNote);
// @ts-expect-error A Check first stage does not establish a note for a refinement.
and(guardCheck, (x: Annotated): x is Annotated => x.note.length > 0);
// @ts-expect-error A legacy second refinement cannot require a narrower domain.
and(isReading, (x: Annotated): x is Annotated => x.note.length > 0);
// @ts-expect-error Explicit arguments cannot claim extra evidence.
and<Event, Annotated, Annotated>(guardCheck, needsNote);
// @ts-expect-error Explicit parser output must be supported by the Check.
safeParseWith<Event, Annotated>(guardCheck);
// @ts-expect-error Plain booleans cannot fulfill a narrower explicit result.
safeParse<Event, Annotated>((_: Event) => true, event);

const contextual = and(guardCheck, (reading): reading is Annotated => {
  const validated: Reading = reading;
  const sameDomain: typeof reading = validated;
  void sameDomain;
  // @ts-expect-error Contextual typing does not erase the callback input.
  void reading.missing;
  return typeof reading.note === 'string';
});
exact<typeof contextual, Check<Event, Annotated>>();
const contextualConstraint = constraint((value) => {
  exact<typeof value, unknown>();
  return Boolean(value);
});
exact<typeof contextualConstraint, Check<unknown, unknown>>();

const positive = and(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);
const positiveOne = and(positive, equals(1));
const disjoint = and(positiveOne, isString);
const widerSecond = and(
  positiveOne,
  constraint((_value: string | number) => true)
);
const unionOutput = and(
  positive,
  (value: unknown): value is 1 | 'other' => value === 1 || value === 'other'
);
exact<typeof positiveOne, Check<unknown, 1>>();
exact<typeof disjoint, Check<unknown, never>>();
exact<typeof widerSecond, Check<unknown, 1>>();
exact<typeof unionOutput, Check<unknown, 1>>();
declare const incompatibleChoice: Check<string, string> | Check<number, number>;
// @ts-expect-error A number is outside one branch of the callback union.
safeParse(incompatibleChoice, 1);
// @ts-expect-error The same incompatible union cannot follow numeric evidence.
and(positive, incompatibleChoice);
const compatibleChoice: Check<unknown, string | number> =
  Math.random() > 0.5
    ? positive
    : and(
        isString,
        constraint((value: string) => value.length > 0)
      );
const compatibleParser = safeParseWith(compatibleChoice);
exact<
  typeof compatibleParser,
  (value: unknown) => ParseResult<string | number>
>();
const impossible = constraint((_value: never) => false);
const neverParser = safeParseWith(impossible);
exact<typeof neverParser, (value: never) => ParseResult<never>>();
// @ts-expect-error never is not widened by a parse input.
safeParse(impossible, 1);

const general = <T>(value: T): value is T & string => typeof value === 'string';
function overloaded(value: number): value is 1;
function overloaded(value: unknown): value is 1 | 'x';
function overloaded(value: unknown) {
  return value === 1 || value === 'x';
}
const genericSecond = and(broadCheck, general);
const overloadedSecond = and(broadCheck, overloaded);
exact<typeof genericSecond, Check<unknown, string>>();
exact<typeof overloadedSecond, Check<unknown, 1 | 'x'>>();
const genericConstraint = constraint(<T>(value: T) => Boolean(value));
const overloadedConstraint = constraint(overloaded);
exact<typeof genericConstraint, Check<unknown, unknown>>();
exact<typeof overloadedConstraint, Check<unknown, unknown>>();

function factory<A, B extends A>(check: Check<A, B>) {
  return safeParseWith(check);
}
function withParser<A, B extends A>(
  check: Check<A, B>
): (value: A) => ParseResult<B>;
function withParser<A, B extends A>(
  check: Check<A, B>,
  value: A
): ParseResult<B>;
function withParser<A, B extends A>(check: Check<A, B>, ...values: [] | [A]) {
  const parse = factory<A, B>(check);
  return values.length === 0 ? parse : parse(values[0]);
}
const customParser = factory(checkGuard);
const stage = withParser(checkGuard, event);
const nullableCheck = constraint(
  (value: number | null | undefined) => value != null
);
const testNull = safeParse(nullableCheck, null);
const testUndefined = safeParse(nullableCheck, undefined);
exact<typeof customParser, (value: Event) => ParseResult<Annotated>>();
exact<typeof stage, ParseResult<Annotated>>();
exact<typeof testNull, ParseResult<number | null | undefined>>();
exact<typeof testUndefined, ParseResult<number | null | undefined>>();

const erased: (value: unknown) => boolean = positive;
const booleanCallback = (_value: unknown): boolean => true;
const erasedResult = safeParse(erased, 'x');
const booleanResult = safeParse(booleanCallback, 1);
const boolList = toBooleanPredicates([positive]);
const boolConsumer = (_value: unknown) => true;
const values = [1, 'x'].filter(positive);
exact<typeof erasedResult, ParseResult<unknown>>();
exact<typeof booleanResult, ParseResult<unknown>>();
exact<typeof values, (string | number)[]>();
const collectionTest = everyArrayValue([1, 'x'], positive);
const projected = equalsBy(isNumberPrimitive, positive)(true);
const legacyEscape = predicateToRefine(positive);
exact<typeof collectionTest, boolean>();
exact<typeof projected, Guard<number>>();
exact<typeof legacyEscape, Refine<unknown, unknown>>();
exact<typeof boolList, ReadonlyArray<(value: unknown) => boolean>>();
exact<GuardedOf<typeof positive>, never>();
exact<GuardedOf<typeof positive | Guard<string>>, string>();

// @ts-expect-error Ordinary callbacks carry no Check evidence.
const fabricated: Check<unknown, number> = boolConsumer;
// @ts-expect-error An ordinary Guard also requires explicit opt-in.
const unselected: Check<unknown, number> = isNumberPrimitive;
// @ts-expect-error Check has no compiler narrowing signature.
const predicate: Guard<number> = positive;
// @ts-expect-error A known domain does not turn a Check into a Refinement.
const refine: Refine<Event, Reading> = guardCheck;
// @ts-expect-error A plain boolean callback does not become an and() check.
and(positive, booleanCallback);
// @ts-expect-error safeParseWith has no boolean fallback.
safeParseWith(booleanCallback);

const unsupported = positive;
// @ts-expect-error andAll requires guards/refinements.
andAll(unsupported);
// @ts-expect-error andAll requires guards/refinements for its additional stages.
andAll(isNumberPrimitive, unsupported);
// @ts-expect-error or requires guards/refinements.
or(isNumberPrimitive, unsupported);
// @ts-expect-error oneOf requires guards/refinements.
oneOf(unsupported);
// @ts-expect-error not needs the legacy complement contract.
not(unsupported);
// @ts-expect-error Standard Schema requires a Guard.
toStandardSchema(unsupported);
// @ts-expect-error assert only exposes guard/refinement overloads.
assert(unsupported, 1);
// @ts-expect-error guardIn rebinds a Guard.
guardIn<number>()(unsupported);
// @ts-expect-error struct fields require predicates.
struct({ value: unsupported });
// @ts-expect-error typedStruct fields require predicates.
typedStruct<{ value: number }>()({ value: unsupported });
// @ts-expect-error optional schema fields require predicates.
optionalKey(unsupported);
// @ts-expect-error arrayOf requires a predicate.
arrayOf(unsupported);
// @ts-expect-error nonEmptyArrayOf requires a predicate.
nonEmptyArrayOf(unsupported);
// @ts-expect-error tupleOf requires predicates.
tupleOf([unsupported]);
// @ts-expect-error recordOf requires predicates.
recordOf(isString, unsupported);
// @ts-expect-error mapOf requires predicates.
mapOf(isString, unsupported);
// @ts-expect-error setOf requires a predicate.
setOf(unsupported);
// @ts-expect-error nullable requires a guard/refinement.
nullable(unsupported);
// @ts-expect-error optional requires a guard/refinement.
optional(unsupported);
// @ts-expect-error nullish requires a guard/refinement.
nullish(unsupported);
// @ts-expect-error nonNull requires a guard/refinement.
nonNull(unsupported);
// @ts-expect-error required requires a guard/refinement.
required(unsupported);
// @ts-expect-error refineKey requires a property refinement.
refineKey('value', unsupported);
// @ts-expect-error refineDefinedKey requires a property refinement.
refineDefinedKey('value', unsupported);
// @ts-expect-error refineIndex requires an element refinement.
refineIndex(0, unsupported);
// @ts-expect-error equalsBy requires a predicate as its precondition.
equalsBy(unsupported, 1);
// @ts-expect-error lazy requires a factory for a predicate.
lazy(() => unsupported);
// @ts-expect-error safeJsonParse requires a predicate.
safeJsonParse('1', unsupported);
