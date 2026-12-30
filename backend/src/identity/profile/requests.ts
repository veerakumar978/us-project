import { z } from 'zod';
import { STATES } from '../reference/states.js';
import { severalLines, singleLine } from '../text.js';

const emptyToNull = (text: string) => text || null;
const ids = (most: number, tooMany: string) =>
  z
    .array(z.int().positive())
    .max(most, tooMany)
    .transform((list) => [...new Set(list)]);

/** Only the fields that are sent are changed. An empty text removes the value. */
export const profileChange = z.strictObject({
  /** The version the person was editing. An older one means that somebody saved in between. */
  version: z.int().positive(),
  displayName: singleLine(80, 'Use 80 characters or fewer.').min(1, 'Enter your name.').optional(),
  headline: singleLine(120, 'Use 120 characters or fewer.').transform(emptyToNull).optional(),
  summary: severalLines(2000, 'Use 2,000 characters or fewer.').transform(emptyToNull).optional(),
  city: singleLine(80, 'Use 80 characters or fewer.').transform(emptyToNull).optional(),
  state: z
    .string()
    .refine((code) => code === '' || Object.hasOwn(STATES, code), 'Choose a state from the list.')
    .transform(emptyToNull)
    .optional(),
  skillIds: ids(30, 'Choose 30 skills or fewer.').optional(),
  interestIds: ids(20, 'Choose 20 interests or fewer.').optional(),
});
export type ProfileChange = z.output<typeof profileChange>;
