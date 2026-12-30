import { useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Star,
  X,
} from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '../../../design-system/Button';
import { SimulatedLabel } from '../../../design-system/Tag';
import {
  AVAILABILITY_LABELS,
  type AvailabilityState,
  type ChatContextLink,
  formatBudget,
  formatMoney,
  type FreelancerCardItem,
  type PaymentStatusView,
  type ProjectItem,
  type ServiceItem,
  type ServicePackageItem,
} from '../../../shared/api/freelance';
import styles from '../freelance.module.css';

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function AvailabilityBadge({ status }: { status: AvailabilityState }) {
  const cls =
    status === 'AVAILABLE'
      ? styles.pillAvailable
      : status === 'BUSY'
        ? styles.pillBusy
        : styles.pillUnavailable;
  return <span className={`${styles.pill} ${cls}`}>{AVAILABILITY_LABELS[status]}</span>;
}

export function PaymentStatusBadge({ payment }: { payment: PaymentStatusView }) {
  return (
    <span className={`${styles.pill} ${styles.pillSimulated}`}>
      <ShieldAlert size={13} aria-hidden="true" />
      <span>{payment.label}</span>
    </span>
  );
}

export function ChatPreviewLink({ chat }: { chat: ChatContextLink }) {
  return (
    <Link
      to={chat.to}
      className={`${styles.pill} ${styles.pillSimulated}`}
      style={{ textDecoration: 'none' }}
    >
      <MessageSquare size={13} aria-hidden="true" />
      <span>{chat.label}</span>
    </Link>
  );
}

export function PriceCardCompare({
  packages,
  selectedId,
  onSelect,
}: {
  packages: ServicePackageItem[];
  selectedId: string | null;
  onSelect: (pkg: ServicePackageItem) => void;
}) {
  return (
    <div className={styles.priceGrid} role="radiogroup" aria-label="Service packages">
      {packages.map((pkg) => {
        const active = selectedId === pkg.id;
        return (
          <button
            key={pkg.id}
            type="button"
            role="radio"
            aria-checked={active}
            className={`${styles.priceCard} ${active ? styles.priceCardSelected : ''}`}
            onClick={() => onSelect(pkg)}
          >
            <div className={styles.between}>
              <span className={`${styles.pill} ${styles.pillTeal}`}>{pkg.tier}</span>
              <span className={styles.muted}>{pkg.name}</span>
            </div>
            <div className={styles.priceAmount}>{formatMoney(pkg.priceCents, pkg.currency)}</div>
            <p className={styles.muted}>{pkg.description}</p>
            <div className={styles.row}>
              <span className={styles.pill}>
                <Clock size={12} aria-hidden="true" /> {pkg.deliveryDays}d delivery
              </span>
              <span className={styles.pill}>
                <RefreshCw size={12} aria-hidden="true" /> {pkg.revisions} rev
              </span>
            </div>
            <ul className={styles.checkList}>
              {pkg.deliverables.map((d) => (
                <li key={d} className={styles.checkItem}>
                  <Check size={14} color="#06626e" aria-hidden="true" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </button>
        );
      })}
    </div>
  );
}

export function FreelancerCard({
  item,
  onToggleSave,
}: {
  item: FreelancerCardItem;
  onToggleSave?: (id: string) => void;
}) {
  return (
    <article className={`${styles.card} ${styles.cardInteractive}`}>
      <div className={styles.between}>
        <div className={styles.row}>
          <div className={styles.avatar} aria-hidden="true">
            {initialsOf(item.displayName)}
          </div>
          <div>
            <Link to={`/freelancing/freelancers/${item.id}`} className={styles.cardTitle}>
              {item.displayName}
            </Link>
            <p className={styles.muted}>{item.headline ?? 'Freelancer'}</p>
          </div>
        </div>
        {onToggleSave && (
          <button
            type="button"
            className={styles.pill}
            style={{ cursor: 'pointer', border: 0 }}
            onClick={() => onToggleSave(item.id)}
            aria-label={item.saved ? `Unsave ${item.displayName}` : `Save ${item.displayName}`}
          >
            <Bookmark size={14} fill={item.saved ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className={styles.row}>
        <AvailabilityBadge status={item.availability} />
        {item.demoAccount && <SimulatedLabel>Demo</SimulatedLabel>}
        {item.avgRating !== null && (
          <span className={styles.stars}>
            <Star size={13} fill="#d97706" color="#d97706" aria-hidden="true" />
            {item.avgRating} ({item.reviewCount})
          </span>
        )}
      </div>

      <div className={styles.row}>
        {item.skills.slice(0, 4).map((s) => (
          <span key={s.id} className={styles.pill}>
            {s.name}
          </span>
        ))}
      </div>

      <div className={styles.between}>
        <span className={styles.muted}>
          {item.startingPriceCents
            ? `From ${formatMoney(item.startingPriceCents, item.currency)}`
            : item.hourlyRateCents
              ? `${formatMoney(item.hourlyRateCents, item.currency)}/hr`
              : `${item.activeServices} services`}
        </span>
        <Link to={`/freelancing/freelancers/${item.id}`} className={styles.sectionLink}>
          View profile
        </Link>
      </div>
    </article>
  );
}

export function ServiceCard({
  item,
  onToggleSave,
}: {
  item: ServiceItem;
  onToggleSave?: (id: string) => void;
}) {
  return (
    <article className={`${styles.card} ${styles.cardInteractive}`}>
      <div className={`${styles.cover} ${styles[`cover_${item.coverTheme}`]}`}>
        <span className={styles.coverTag}>{item.categoryName}</span>
        {item.isDemo && <span className={styles.coverTag}>Demo</span>}
      </div>

      <div className={styles.between}>
        <Link to={`/freelancing/services/${item.id}`} className={styles.cardTitle}>
          {item.title}
        </Link>
        {onToggleSave && (
          <button
            type="button"
            className={styles.pill}
            style={{ cursor: 'pointer', border: 0 }}
            onClick={() => onToggleSave(item.id)}
            aria-label={item.saved ? `Unsave ${item.title}` : `Save ${item.title}`}
          >
            <Bookmark size={14} fill={item.saved ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        )}
      </div>

      <p className={styles.muted}>
        {item.freelancer?.displayName ?? 'Freelancer'}
        {item.avgRating !== null ? ` · ${item.avgRating}★ (${item.reviewCount})` : ''}
      </p>

      <div className={styles.between}>
        <span className={styles.pill}>
          From {formatMoney(item.startingPriceCents, item.currency)}
        </span>
        <span className={styles.muted}>
          {item.fastestDeliveryDays ? `${item.fastestDeliveryDays}d fastest` : 'Custom timing'}
        </span>
      </div>
    </article>
  );
}

export function ProjectCard({
  item,
  onToggleSave,
}: {
  item: ProjectItem;
  onToggleSave?: (id: string) => void;
}) {
  return (
    <article className={`${styles.card} ${styles.cardInteractive}`}>
      <div className={styles.between}>
        <div className={styles.row}>
          <span className={`${styles.pill} ${styles.pillTeal}`}>{item.categoryName}</span>
          <span className={styles.pill}>{item.workMode}</span>
          {item.isDemo && <SimulatedLabel>Demo</SimulatedLabel>}
        </div>
        {onToggleSave && (
          <button
            type="button"
            className={styles.pill}
            style={{ cursor: 'pointer', border: 0 }}
            onClick={() => onToggleSave(item.id)}
            aria-label={item.saved ? `Unsave ${item.title}` : `Save ${item.title}`}
          >
            <Bookmark size={14} fill={item.saved ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        )}
      </div>

      <Link to={`/freelancing/projects/${item.id}`} className={styles.cardTitle}>
        {item.title}
      </Link>
      <p className={styles.muted}>
        {item.description.length > 140 ? `${item.description.slice(0, 140)}…` : item.description}
      </p>

      <div className={styles.row}>
        {item.skills.slice(0, 4).map((s) => (
          <span key={s.id} className={styles.pill}>
            {s.name}
          </span>
        ))}
      </div>

      <div className={styles.between}>
        <strong>{formatBudget(item)}</strong>
        <span className={styles.muted}>
          {item.proposalCount} proposals
          {item.deadline ? ` · Due ${item.deadline}` : ''}
        </span>
      </div>
    </article>
  );
}

export function QuickHireModal({
  title,
  defaultPriceCents,
  defaultDays,
  defaultCurrency = 'USD',
  onClose,
  onSubmit,
}: {
  title: string;
  defaultPriceCents: number;
  defaultDays: number;
  defaultCurrency?: string;
  onClose: () => void;
  onSubmit: (data: {
    requirements: string;
    proposedPriceCents: number;
    currency: string;
    deliveryDays: number;
    notes: string;
  }) => Promise<void>;
}) {
  const [requirements, setRequirements] = useState('');
  const [price, setPrice] = useState(String(Math.max(1, Math.round(defaultPriceCents / 100))));
  const [days, setDays] = useState(String(defaultDays || 7));
  const [currency, setCurrency] = useState(defaultCurrency);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (requirements.trim().length < 10) {
      setError('Describe your requirements in at least 10 characters.');
      return;
    }
    const priceCents = Math.round(Number(price) * 100);
    const deliveryDays = Number(days);
    if (
      !Number.isFinite(priceCents) ||
      priceCents <= 0 ||
      !Number.isFinite(deliveryDays) ||
      deliveryDays < 1
    ) {
      setError('Enter a valid price and delivery duration.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        requirements: requirements.trim(),
        proposedPriceCents: priceCents,
        currency,
        deliveryDays,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send hiring request.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label={title}>
      <div className={styles.modal}>
        <div className={styles.between}>
          <h2>{title}</h2>
          <button
            type="button"
            className={styles.pill}
            style={{ cursor: 'pointer', border: 0 }}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <p className={styles.muted}>
          No active project is created until the freelancer accepts and confirms your terms.
        </p>
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            <span className={styles.label}>Project requirements</span>
            <textarea
              className={styles.textarea}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="Outline what you need delivered, goals, and key expectations…"
              required
            />
          </label>
          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Proposed price</span>
              <input
                className={styles.input}
                type="number"
                min="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Currency</span>
              <select
                className={styles.select}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                <option value="USD">USD</option>
                <option value="INR">INR</option>
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Delivery days</span>
              <input
                className={styles.input}
                type="number"
                min="1"
                max="365"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                required
              />
            </label>
          </div>
          <label className={styles.field}>
            <span className={styles.label}>Additional notes (optional)</span>
            <input
              className={styles.input}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Timezone, reference links, or preferred kickoff date"
            />
          </label>
          {error && <p className={styles.errorText}>{error}</p>}
          <div className={styles.row}>
            <Button type="submit" disabled={busy}>
              {busy ? 'Sending…' : 'Send hiring request'}
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function QuoteModal({
  title,
  onClose,
  onSubmit,
}: {
  title: string;
  onClose: () => void;
  onSubmit: (data: {
    requestNotes: string;
    budgetHintCents?: number | null;
    expectedDeadline?: string | null;
  }) => Promise<void>;
}) {
  const [notes, setNotes] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (notes.trim().length < 10) {
      setError('Describe what you need quoted in at least 10 characters.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        requestNotes: notes.trim(),
        budgetHintCents: budget ? Math.round(Number(budget) * 100) : null,
        expectedDeadline: deadline || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not request quotation.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label={title}>
      <div className={styles.modal}>
        <div className={styles.between}>
          <h2>{title}</h2>
          <button
            type="button"
            className={styles.pill}
            style={{ cursor: 'pointer', border: 0 }}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            <span className={styles.label}>What do you need quoted?</span>
            <textarea
              className={styles.textarea}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe deliverables, context, and constraints…"
              required
            />
          </label>
          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Optional budget hint (USD)</span>
              <input
                className={styles.input}
                type="number"
                min="1"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g. 1200"
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Target deadline</span>
              <input
                className={styles.input}
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </label>
          </div>
          {error && <p className={styles.errorText}>{error}</p>}
          <div className={styles.row}>
            <Button type="submit" disabled={busy}>
              {busy ? 'Sending…' : 'Request U Quote'}
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
