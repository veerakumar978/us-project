import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '../../../design-system/Button';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { formatMoney, freelanceApi } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import styles from '../freelance.module.css';

const TABS = ['ALL', 'SUBMITTED', 'SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'] as const;

export function MyProposalsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]>('ALL');
  const list = useQuery({
    queryKey: ['freelance', 'my-proposals'],
    queryFn: freelanceApi.myProposals,
  });

  const filtered = (list.data?.items ?? []).filter((item) => tab === 'ALL' || item.status === tab);

  return (
    <FreelanceShell
      title="My Proposals"
      subtitle="Track every submitted proposal and withdraw pending ones anytime."
      breadcrumbs={[{ label: 'U Freelancing', to: '/freelancing' }, { label: 'My Proposals' }]}
    >
      <div className={styles.tabs} role="tablist" aria-label="Filter proposals by status">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={`${styles.tab} ${tab === t ? styles.tabActive : ''}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {list.isError && <Message tone="error" title="Could not load proposals" />}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText size={24} aria-hidden="true" />}
          title="No proposals in this view"
          description="Explore open projects to submit a proposal."
        />
      ) : (
        <div className={styles.stack}>
          {filtered.map((p) => (
            <article key={p.id} className={styles.card}>
              <div className={styles.between}>
                <Link to={`/freelancing/projects/${p.projectId}`} className={styles.cardTitle}>
                  {p.projectTitle ?? 'Project'}
                </Link>
                <span className={`${styles.pill} ${styles.pillTeal}`}>{p.status}</span>
              </div>
              <p className={styles.muted}>{p.coverMessage}</p>
              <div className={styles.between}>
                <strong>
                  {formatMoney(p.proposedPriceCents, p.currency)} · {p.deliveryDays} days
                </strong>
                {(p.status === 'SUBMITTED' || p.status === 'SHORTLISTED') && (
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      await freelanceApi.decideProposal(p.id, 'WITHDRAWN');
                      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
                    }}
                  >
                    Withdraw
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </FreelanceShell>
  );
}
