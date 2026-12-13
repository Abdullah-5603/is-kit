import { and, constraint, isNumberPrimitive, safeParse } from 'is-kit';
import type { ParseResult } from 'is-kit';

const positive = and(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);
const ordinary = (_: unknown): boolean => true;
// Spreading drops the call signature, but TypeScript keeps the phantom
// property in the spread type. The resulting callable is the target.
const contaminated = Object.assign(ordinary, { ...positive });
const result: ParseResult<number> = safeParse(contaminated, 'wrong');
console.log(result); // { valid: true, value: 'wrong' }
