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

export type LinkHostType = 'YOUTUBE' | 'GITHUB' | 'ARTICLE' | 'OTHER';

export function classifyLinkHost(rawUrl: string): LinkHostType {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtu.be'
    ) {
      return 'YOUTUBE';
    }
    if (host === 'github.com' || host === 'www.github.com') return 'GITHUB';
    if (host.includes('medium.com') || host.includes('dev.to') || host.includes('docs.')) {
      return 'ARTICLE';
    }
    return 'OTHER';
  } catch {
    return 'OTHER';
  }
}

export const likePattern = (raw: string) =>
  `%${raw.trim().replaceAll('%', '\\%').replaceAll('_', '\\_')}%`;

export const canonicalPair = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a]);
