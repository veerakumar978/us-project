import { useQuery } from '@tanstack/react-query';
import { Briefcase, FolderKanban, Inbox, PlusCircle, Sparkles } from 'lucide-react';
import { ButtonLink } from '../../../design-system/ButtonLink';
import { Message } from '../../../design-system/Message';
import { useAccount } from '../../identity';
import { freelanceApi } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import { AvailabilityBadge } from '../components/SharedPieces';
import styles from '../freelance.module.css';

export function FreelanceDashboardPage() {
  const account = useAccount();
  const isClient = account.roles.some((r) => r.code === 'CLIENT');
  const isFreelancer = account.roles.some((r) => r.code === 'FREELANCER');

  const stats = useQuery({ queryKey: ['freelance', 'dashboard'], queryFn: freelanceApi.dashboard });

  return (
    <FreelanceShell
      title="Freelancing Dashboard"
      subtitle="Live totals from your real U Freelancing records. Switch workspaces anytime without separate accounts."
      breadcrumbs={[{ label: 'U Freelancing', to: '/freelancing' }, { label: 'Dashboard' }]}
      primaryAction={
        <div className={styles.row}>
          {isClient && (
            <ButtonLink to="/freelancing/projects/new">
              <PlusCircle size={16} aria-hidden="true" /> Post a project
            </ButtonLink>
          )}
          {isFreelancer && (
            <ButtonLink to="/freelancing/my-services" variant={isClient ? 'secondary' : 'primary'}>
              <Sparkles size={16} aria-hidden="true" /> Manage services
            </ButtonLink>
          )}
        </div>
      }
    >
      {stats.isError && <Message tone="error" title="Could not load dashboard metrics" />}

      {stats.data && (
        <div className={styles.stack}>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Open opportunities</span>
              <span className={styles.statValue}>{stats.data.openOpportunities}</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Active engagements</span>
              <span className={styles.statValue}>{stats.data.activeEngagements}</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Completed work</span>
              <span className={styles.statValue}>{stats.data.completedEngagements}</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Pending requests & quotes</span>
              <span className={styles.statValue}>{stats.data.pendingRequests}</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Saved items</span>
              <span className={styles.statValue}>{stats.data.savedCount}</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Reviews</span>
              <span className={styles.statValue}>
                {stats.data.avgRating !== null ? `${stats.data.avgRating}★` : '—'}
              </span>
            </div>
          </div>

          <div className={styles.wideGrid}>
            {isFreelancer && (
              <section className={styles.card}>
                <div className={styles.between}>
                  <h2>Freelancer view</h2>
                  <AvailabilityBadge status={stats.data.availability} />
                </div>
                <p className={styles.muted}>
                  {stats.data.activeServices} active services · {stats.data.submittedProposals}{' '}
                  proposals submitted
                </p>
                <div className={styles.row}>
                  <ButtonLink to="/freelancing/my-services" variant="secondary">
                    <Briefcase size={15} aria-hidden="true" /> Services & U Proof
                  </ButtonLink>
                  <ButtonLink to="/freelancing/my-proposals" variant="secondary">
                    Proposals
                  </ButtonLink>
                </div>
              </section>
            )}

            {isClient && (
              <section className={styles.card}>
                <h2>Client view</h2>
                <p className={styles.muted}>
                  {stats.data.postedProjects} posted projects · {stats.data.receivedProposals}{' '}
                  active proposals waiting
                </p>
                <div className={styles.row}>
                  <ButtonLink to="/freelancing/my-projects" variant="secondary">
                    <FolderKanban size={15} aria-hidden="true" /> My projects
                  </ButtonLink>
                  <ButtonLink to="/freelancing/freelancers" variant="secondary">
                    Find talent
                  </ButtonLink>
                </div>
              </section>
            )}

            <section className={styles.card}>
              <h2>Requests & delivery</h2>
              <p className={styles.muted}>
                Review incoming Quick Hire requests, respond to U Quotes, and approve deliverables
                in U Progress.
              </p>
              <div className={styles.row}>
                <ButtonLink to="/freelancing/requests" variant="secondary">
                  <Inbox size={15} aria-hidden="true" /> Requests & Quotes
                </ButtonLink>
                <ButtonLink to="/freelancing/engagements" variant="secondary">
                  Engagements
                </ButtonLink>
              </div>
            </section>
          </div>

          {!isClient && !isFreelancer && (
            <Message tone="info" title="Add Freelancer or Client role to unlock publishing">
              Visit Account to enable Freelancer, Client, or both roles on your single Unified
              Platform account.
            </Message>
          )}
        </div>
      )}
    </FreelanceShell>
  );
}
