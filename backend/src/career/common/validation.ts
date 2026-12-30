import { z } from 'zod';
import { AppError } from '../../platform/index.js';

export const safeUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Enter a valid http:// or https:// URL.' },
  );

export const optionalSafeUrl = safeUrl.or(z.literal('')).transform((v) => (v === '' ? null : v));

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .or(z.literal(''))
    .transform((v) => (v === '' ? null : v));

export const stateCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}$/, 'Use a 2-letter US state code.')
  .or(z.literal(''))
  .transform((v) => (v === '' ? null : v));

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.')
  .or(z.literal(''))
  .transform((v) => (v === '' ? null : v));

export const isoDateTime = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Enter a valid date and time.' });

export function assertUuid(id: string, message = 'This item is not available.'): string {
  if (!z.guid().safeParse(id).success) {
    throw new AppError(404, 'NOT_FOUND', message);
  }
  return id;
}

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned.length >= 2 ? cleaned : `org-${Date.now()}`;
}

export function parsePage(query: Record<string, unknown>, defaultSize = 12, maxSize = 50) {
  const rawPage = Number(query.page ?? 1);
  const rawSize = Number(query.pageSize ?? defaultSize);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize =
    Number.isFinite(rawSize) && rawSize >= 1 ? Math.min(Math.floor(rawSize), maxSize) : defaultSize;
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function csvStringList(value: unknown): string[] {
  if (typeof value !== 'string' || !value.trim()) return [];
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function csvIntList(value: unknown): number[] {
  return csvStringList(value)
    .map((s) => Number(s))
    .filter((n) => Number.isInteger(n) && n > 0);
}
