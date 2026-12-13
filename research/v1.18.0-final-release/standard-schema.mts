import { isString, struct, toStandardSchema } from 'is-kit';
import type { StandardSchemaV1 } from '@standard-schema/spec';

const shape = struct({ name: isString });
const schema = toStandardSchema(shape) satisfies StandardSchemaV1;
type Output = StandardSchemaV1.InferOutput<typeof schema>;

async function useSchema<T extends StandardSchemaV1>(
  input: unknown,
  schema: T
) {
  return await schema['~standard'].validate(input, { libraryOptions: {} });
}

const input: Output = { name: 'Ada' };
const result = await useSchema(input, schema);
if (result.issues || result.value !== input) {
  throw new Error('Expected successful validation to preserve input identity');
}
const rejected = await useSchema({ name: 7 }, schema);
if (rejected.issues?.[0]?.message !== 'Invalid value') {
  throw new Error('Expected a Standard Schema issue');
}
