import { isNumber, isNumberPrimitive } from 'is-kit';

function readValue(): string | number {
  return Infinity;
}

const value = readValue();
if (!isNumber(value)) {
  // Both packages accept this as string, even when value is Infinity.
  console.log(value.toUpperCase());
}
console.log(isNumberPrimitive(value));
