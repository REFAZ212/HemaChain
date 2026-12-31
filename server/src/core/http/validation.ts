import type { ZodTypeAny, z } from 'zod';
import { AppError } from '../errors.js';

export function parseInput<TSchema extends ZodTypeAny>(
  schema: TSchema,
  input: unknown,
): z.infer<TSchema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const detail = result.error.issues
      .map((issue) => {
        const field = issue.path.length > 0 ? issue.path.join('.') : 'input';
        return `${field}: ${issue.message}`;
      })
      .join('; ');
    throw new AppError(400, 'VALIDATION_ERROR', `Data tidak valid: ${detail}`);
  }
  return result.data;
}
