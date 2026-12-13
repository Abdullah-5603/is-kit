import {
  and,
  constraint,
  isNumberPrimitive,
  isString,
  safeParseWith,
  struct
} from '@nyaomaru/is-kit';

const numeric = and(
  isNumberPrimitive,
  constraint((n: number) => n > 0)
);
const textual = and(
  isString,
  constraint((s: string) => s.length > 0)
);
function parse(input: unknown, chooseNumber: boolean) {
  return safeParseWith(chooseNumber ? numeric : textual)(input);
}

const object = Object.freeze({ name: 'Ada' });
const isNamed = struct({ name: isString });
const accepts = and(
  isNamed,
  constraint((input: { name: string }) => input.name.length > 0)
);
const original = safeParseWith(accepts)(object);
if (
  !original.valid ||
  original.value !== object ||
  !parse(1, true).valid ||
  !parse('Ada', false).valid ||
  parse(-1, true).valid
) {
  throw new Error('Deno Check validation failed');
}
