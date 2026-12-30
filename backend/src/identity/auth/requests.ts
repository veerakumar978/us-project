import { z } from 'zod';
import { singleLine } from '../text.js';

const email = z
  .string('Enter your email address.')
  .trim()
  .toLowerCase()
  .min(1, 'Enter your email address.')
  .max(254, 'Enter a shorter email address.')
  .pipe(z.email('Enter an email address like name@example.com.'));

export const registration = z.strictObject({
  displayName: singleLine(80, 'Enter a name of 80 characters or fewer.').min(1, 'Enter your name.'),
  email,
  password: z
    .string('Enter a password.')
    .min(12, 'Use at least 12 characters.')
    .max(128, 'Use 128 characters or fewer.'),
});
export type Registration = z.output<typeof registration>;

/** Says nothing about password rules: any failure gets the same general answer. */
export const signIn = z.strictObject({
  email,
  password: z.string('Enter your password.').min(1, 'Enter your password.').max(1000),
});
export type SignIn = z.output<typeof signIn>;

export const verification = z.strictObject({
  code: z
    .string('Enter the 6-digit code.')
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code.'),
});
