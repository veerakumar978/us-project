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

export function assertUuid(id: string): string {
  if (!z.guid().safeParse(id).success) {
    throw AppError.notFound();
  }
  return id;
}

export function slugify(input: string): string {
  const clean = input
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
    .slice(0, 75);
  return `${clean.length >= 3 ? clean : 'course'}-${Math.random().toString(36).slice(2, 6)}`;
}

export function parsePage(query: Record<string, unknown>, defaultSize = 12, maxSize = 50) {
  const rawPage = Number(query.page ?? 1);
  const rawSize = Number(query.pageSize ?? defaultSize);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize =
    Number.isFinite(rawSize) && rawSize >= 1 ? Math.min(Math.floor(rawSize), maxSize) : defaultSize;
  return { page, pageSize, offset: (page - 1) * pageSize };
}
