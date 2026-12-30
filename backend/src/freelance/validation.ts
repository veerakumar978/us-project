import { z } from 'zod';

export const uuidSchema = z.uuid();

export const httpsUrl = z
  .string()
  .trim()
  .max(500, 'Use 500 characters or fewer.')
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' && Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }, 'Use a valid https:// web address.');

export const optionalHttpsUrl = z
  .union([httpsUrl, z.literal(''), z.null()])
  .optional()
  .transform((value) => (value ? value : null));

export const likePattern = (raw: string) =>
  `%${raw.trim().replaceAll('%', '\\%').replaceAll('_', '\\_')}%`;

export const currencySchema = z.enum(['USD', 'INR']).default('USD');
