export const labelize = (value: string | null | undefined): string => {
  if (!value) return '—';
  return value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

export function formatSalary(
  salary: { min: number | null; max: number | null; currency: string; period: string } | null,
): string {
  if (!salary || (salary.min === null && salary.max === null)) return 'Not disclosed';
  const fmt = (n: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: salary.currency || 'USD',
      maximumFractionDigits: 0,
    }).format(n);
  const period =
    salary.period === 'HOUR'
      ? '/hr'
      : salary.period === 'MONTH'
        ? '/mo'
        : salary.period === 'PROJECT'
          ? ' project'
          : '/yr';
  if (salary.min !== null && salary.max !== null)
    return `${fmt(salary.min)} – ${fmt(salary.max)}${period}`;
  if (salary.min !== null) return `From ${fmt(salary.min)}${period}`;
  return `Up to ${fmt(salary.max!)}${period}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(value: string | null | undefined, tz?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: tz,
      timeZoneName: tz ? 'short' : undefined,
    }).format(d);
  } catch {
    return formatDate(value);
  }
}

export function formatLocation(
  city?: string | null,
  state?: string | null,
  arrangement?: string | null,
): string {
  const place = [city, state].filter(Boolean).join(', ');
  if (arrangement === 'REMOTE') return place ? `Remote (${place})` : 'Remote';
  return place || (arrangement ? labelize(arrangement) : 'Location not specified');
}

export type BadgeTone = 'neutral' | 'success' | 'info' | 'warning' | 'error' | 'demo';

export function statusTone(status: string): BadgeTone {
  switch (status) {
    case 'VERIFIED':
    case 'DETAILS_CONFIRMED':
    case 'EMPLOYER_CONFIRMED':
    case 'SUPPORTED':
    case 'STRONG_EVIDENCE':
    case 'SHORTLISTED':
    case 'SELECTED':
    case 'ACCEPTED':
    case 'PUBLISHED':
    case 'COMPLETED':
    case 'ACTION_TAKEN':
    case 'STRONG_FIT':
    case 'ADVANCE':
      return 'success';
    case 'EMPLOYER_REVIEWED':
    case 'REVIEWED':
    case 'EVIDENCE_LINKED':
    case 'PARTIALLY_SUPPORTED':
    case 'UNDER_REVIEW':
    case 'ASSESSMENT':
    case 'INTERVIEW':
    case 'IN_PROGRESS':
    case 'SCHEDULED':
    case 'RESCHEDULED':
    case 'MEETS_EXPECTATIONS':
    case 'SUBMITTED':
      return 'info';
    case 'VERIFICATION_PENDING':
    case 'SUBMITTED_FOR_REVIEW':
    case 'SELF_REPORTED':
    case 'NEEDS_EVIDENCE':
    case 'NEEDS_DISCUSSION':
    case 'PENDING':
    case 'HOLD':
    case 'DRAFT':
    case 'IN_REVIEW':
      return 'warning';
    case 'REJECTED':
    case 'SUSPENDED':
    case 'REPORTED':
    case 'MISSING':
    case 'DECLINED':
    case 'CANCELLED':
    case 'DO_NOT_ADVANCE':
    case 'INSUFFICIENT':
    case 'OPEN':
      return 'error';
    default:
      return 'neutral';
  }
}
