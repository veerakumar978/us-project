import type { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';
import { AppError } from './app-error.js';

/** Checks a request body. Use strict schemas, so that unexpected fields are refused. */
export class ZodPipe<T extends z.ZodType> implements PipeTransform<unknown, z.output<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.output<T> {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;
    const seen = new Set<string>();
    const fieldErrors = result.error.issues
      .flatMap((issue) =>
        issue.code === 'unrecognized_keys'
          ? issue.keys.map((key) => ({ field: key, message: 'This field is not accepted.' }))
          : [{ field: issue.path.join('.'), message: issue.message }],
      )
      .filter(({ field }) => !seen.has(field) && seen.add(field));
    throw AppError.invalid(fieldErrors);
  }
}
