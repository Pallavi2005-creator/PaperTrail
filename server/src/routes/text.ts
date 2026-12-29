import { z } from 'zod';

/** PostgreSQL cannot store the null character, so refuse it here with a clear message. */
export function text(maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength, `must be ${maxLength} characters or fewer`)
    .refine((value) => !value.includes('\0'), 'contains a character that is not allowed');
}
