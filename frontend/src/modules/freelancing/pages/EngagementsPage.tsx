import { useQuery } from '@tanstack/react-query';
import { FolderKanban } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { formatMoney, freelanceApi, STAGE_LABELS } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import { PaymentStatusBadge } from '../components/SharedPieces';
import styles from '../freelance.module.css';

export function EngagementsPage() {
  const list = useQuery({
    queryKey: ['freelance', 'engagements'],
    queryFn: freelanceApi.engagements,
  });

  return (
    <FreelanceShell
      title="Engagements"
      subtitle="Track accepted work in U Progress. Payments remain strictly simulated (no money is moved)."
      breadcrumbs={[{ label: 'U Freelancing', to: '/freelancing' }, { label: 'Engagements' }]}
    >
      <div className={styles.banner}>
        Simulated payment notice: This POC records agreed amounts only. No wallet, escrow, or real
        payment transfer exists.
      </div>

      {list.isError && <Message tone="error" title="Could not load engagements" />}

      {list.data && list.data.items.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={24} aria-hidden="true" />}
          title="No active engagements yet"
          description="Accept a proposal, Quick Hire request, or U Quote to open a U Progress workspace."
        />
      ) : (
        <div className={styles.stack}>
          {(list.data?.items ?? []).map((e) => (
            <article key={e.id} className={styles.card}>
              <div className={styles.between}>
                <div>
                  <Link to={`/freelancing/engagements/${e.id}`} className={styles.cardTitle}>
                    {e.title}
                  </Link>
                  <p className={styles.muted}>
                    {e.isClient
                      ? `Freelancer: ${e.freelancer?.displayName ?? '—'}`
                      : `Client: ${e.client?.displayName ?? '—'}`}
                    {' · '}Source: {e.sourceType}
                  </p>
                </div>
                <span className={`${styles.pill} ${styles.pillTeal}`}>{STAGE_LABELS[e.stage]}</span>
              </div>
              <div className={styles.between}>
                <strong>{formatMoney(e.agreedAmountCents, e.currency)}</strong>
                <PaymentStatusBadge payment={e.payment} />
              </div>
            </article>
          ))}
        </div>
      )}
    </FreelanceShell>
  );
}
