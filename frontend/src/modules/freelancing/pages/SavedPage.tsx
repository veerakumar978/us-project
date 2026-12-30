import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '../../../design-system/Button';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { freelanceApi } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import styles from '../freelance.module.css';

export function SavedFreelancePage() {
  const queryClient = useQueryClient();
  const saved = useQuery({ queryKey: ['freelance', 'saved'], queryFn: freelanceApi.saved });

  const linkFor = (itemType: string, targetId: string) => {
    if (itemType === 'FREELANCER') return `/freelancing/freelancers/${targetId}`;
    if (itemType === 'SERVICE') return `/freelancing/services/${targetId}`;
    return `/freelancing/projects/${targetId}`;
  };

  return (
    <FreelanceShell
      title="Saved"
      subtitle="Bookmarked freelancers, fixed-price services, and open projects."
      breadcrumbs={[{ label: 'U Freelancing', to: '/freelancing' }, { label: 'Saved' }]}
    >
      {saved.isError && <Message tone="error" title="Could not load saved items" />}

      {saved.data && saved.data.items.length === 0 ? (
        <EmptyState
          icon={<Bookmark size={24} aria-hidden="true" />}
          title="Nothing saved yet"
          description="Bookmark freelancers, services, or projects as you browse."
        />
      ) : (
        <div className={styles.stack}>
          {(saved.data?.items ?? []).map((item) => (
            <article key={item.id} className={styles.card}>
              <div className={styles.between}>
                <div className={styles.row}>
                  <span className={`${styles.pill} ${styles.pillTeal}`}>{item.itemType}</span>
                  <Link to={linkFor(item.itemType, item.targetId)} className={styles.cardTitle}>
                    Open saved {item.itemType.toLowerCase()}
                  </Link>
                </div>
                <Button
                  variant="secondary"
                  onClick={async () => {
                    await freelanceApi.toggleSaved(item.itemType, item.targetId);
                    void queryClient.invalidateQueries({ queryKey: ['freelance'] });
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" /> Remove
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </FreelanceShell>
  );
}
