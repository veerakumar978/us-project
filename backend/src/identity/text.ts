import { z } from 'zod';

const PLAIN_TEXT = 'Use letters, numbers and common punctuation only.';

/**
 * Profile text is stored as typed and always displayed as text, never as HTML. Invisible control
 * and direction-changing characters are refused, because they can disguise a name.
 */
// eslint-disable-next-line no-control-regex
const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/;

export const singleLine = (most: number, tooLong: string) =>
  z
    .string()
    .trim()
    .max(most, tooLong)
    .refine((text) => !HIDDEN.test(text), PLAIN_TEXT);

export const severalLines = (most: number, tooLong: string) =>
  z
    .string()
    .transform((text) => text.replaceAll('\r\n', '\n').trim())
    .pipe(
      z
        .string()
        .max(most, tooLong)
        .refine((text) => !HIDDEN.test(text.replaceAll(/[\n\t]/g, '')), PLAIN_TEXT),
    );
