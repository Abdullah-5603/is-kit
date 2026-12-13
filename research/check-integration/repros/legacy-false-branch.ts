import { and, isNumberPrimitive, isPositive, predicateToRefine } from 'is-kit';

const legacyComposed = and(
  isNumberPrimitive,
  predicateToRefine<number>((value) => value > 0)
);

for (const predicate of [isPositive, legacyComposed]) {
  const describe = (input: number | string) => {
    if (!predicate(input)) return input.toUpperCase();
    return input.toFixed();
  };
  try {
    describe(-1);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    console.log(error.message);
  }
}
