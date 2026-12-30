import { z } from 'zod';
import { AppError } from '../../platform/index.js';

export const ALLOWED_ATTACHMENT_TYPES: Record<string, readonly string[]> = {
  '.txt': ['text/plain'],
  '.md': ['text/markdown', 'text/plain'],
  '.csv': ['text/csv', 'text/plain'],
  '.json': ['application/json', 'text/plain'],
  '.pdf': ['application/pdf'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.webp': ['image/webp'],
};

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MiB

export const safeLinkUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => {
      if (v.startsWith('/') && !v.startsWith('//')) return true;
      try {
        const u = new URL(v);
        return u.protocol === 'https:' || u.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Enter a valid relative path or http(s) URL.' },
  );

export const optionalSafeLinkUrl = safeLinkUrl
  .or(z.literal(''))
  .transform((v) => (v === '' ? null : v));

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .or(z.literal(''))
    .transform((v) => (v === '' ? null : v));

export function assertUuid(id: string): string {
  if (!z.guid().safeParse(id).success) throw AppError.notFound();
  return id;
}

export function sanitizeFileName(raw: string): string {
  return raw
    .replaceAll(/[\\/]/g, '_')
    .replaceAll(/[^a-zA-Z0-9._ -]/g, '_')
    .trim()
    .slice(0, 160);
}

export function validateAttachmentMeta(fileName: string, mimeType: string, sizeBytes: number) {
  const clean = sanitizeFileName(fileName);
  const dot = clean.lastIndexOf('.');
  const ext = dot >= 0 ? clean.slice(dot).toLowerCase() : '';
  const allowedMimes = ALLOWED_ATTACHMENT_TYPES[ext];
  if (!allowedMimes || !allowedMimes.includes(mimeType.toLowerCase())) {
    throw AppError.invalid([
      {
        field: 'file',
        message: 'Allowed types: .txt, .md, .csv, .json, .pdf, .png, .jpg, .jpeg, .webp.',
      },
    ]);
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_ATTACHMENT_BYTES) {
    throw AppError.invalid([{ field: 'file', message: 'File size must be between 1 B and 5 MB.' }]);
  }
  return { cleanName: clean, ext };
}
