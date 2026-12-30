import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderKanban, PlusCircle } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '../../../design-system/Button';
import { ButtonLink } from '../../../design-system/ButtonLink';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { formatBudget, freelanceApi } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import styles from '../freelance.module.css';

export function MyProjectsPage() {
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: ['freelance', 'my-projects'],
    queryFn: () => freelanceApi.projects({ ownOnly: true }),
  });

  return (
    <FreelanceShell
      title="My Projects"
      subtitle="Manage your posted briefs, open drafts, and review incoming proposals."
      breadcrumbs={[{ label: 'U Freelancing', to: '/freelancing' }, { label: 'My Projects' }]}
      primaryAction={
        <ButtonLink to="/freelancing/projects/new">
          <PlusCircle size={16} aria-hidden="true" /> Post a project
        </ButtonLink>
      }
    >
      {list.isError && <Message tone="error" title="Could not load your projects" />}

      {list.data && list.data.items.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={24} aria-hidden="true" />}
          title="You have not posted any projects yet"
          description="Create your first project brief to start receiving freelancer proposals."
          action={<ButtonLink to="/freelancing/projects/new">Post a project</ButtonLink>}
        />
      ) : (
        <div className={styles.stack}>
          {(list.data?.items ?? []).map((p) => (
            <article key={p.id} className={styles.card}>
              <div className={styles.between}>
                <Link to={`/freelancing/projects/${p.id}`} className={styles.cardTitle}>
                  {p.title}
                </Link>
                <span className={`${styles.pill} ${styles.pillTeal}`}>{p.status}</span>
              </div>
              <p className={styles.muted}>
                {formatBudget(p)} · {p.proposalCount} proposals · {p.categoryName}
              </p>
              <div className={styles.row}>
                <ButtonLink to={`/freelancing/projects/${p.id}`} variant="secondary">
                  View & review proposals
                </ButtonLink>
                {p.status === 'DRAFT' && (
                  <Button
                    onClick={async () => {
                      await freelanceApi.changeProjectStatus(p.id, 'OPEN');
                      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
                    }}
                  >
                    Publish now
                  </Button>
                )}
                {p.status === 'OPEN' && (
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      await freelanceApi.changeProjectStatus(p.id, 'CANCELLED');
                      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
                    }}
                  >
                    Cancel project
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
