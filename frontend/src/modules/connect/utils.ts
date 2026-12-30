export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return [words[0], words.length > 1 ? words.at(-1) : undefined]
    .map((w) => (w ? [...w][0] : ''))
    .join('')
    .toUpperCase();
}

export function relativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86_400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604_800) return `${Math.floor(diffSec / 86_400)}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function safeDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export const POST_TYPE_LABELS = {
  UPDATE: 'Update',
  HELP_REQUEST: 'U Help',
  BUILD_UPDATE: 'Build in Public',
  RESOURCE_SHARE: 'Learning Link',
  REPOST: 'Shared',
} as const;

export const PROJECT_STATUS_LABELS = {
  IDEA: 'Idea',
  BUILDING: 'Building',
  LAUNCHED: 'Launched',
  PAUSED: 'Paused',
} as const;

export const DIFFICULTY_LABELS = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
} as const;
