import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Button } from '../../../../design-system/Button';
import { ButtonLink } from '../../../../design-system/ButtonLink';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Message } from '../../../../design-system/Message';
import { Skeleton } from '../../../../design-system/Skeleton';
import {
  getCareerDashboard,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../../../shared/api/career';
import { CareerShell } from '../../components/CareerShell';
import {
  formatDate,
  formatDateTime,
  formatLocation,
  labelize,
} from '../../components/careerFormat';
import {
  careerStyles as ui,
  ProgressMeter,
  SectionCard,
  StatCard,
  StatusBadge,
} from '../../components/CareerUi';

export function CareerHomePage() {
  const qc = useQueryClient();
  const dash = useQuery({ queryKey: ['career', 'dashboard'], queryFn: getCareerDashboard });

  const markOne = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'dashboard'] }),
  });
  const markAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'dashboard'] }),
  });

  const data = dash.data;

  return (
    <CareerShell
      workspace="candidate"
      title="Career Home"
      subtitle="Discover Your Potential. Prove Your Skills. Build Your Future."
      action={
        <ButtonLink to="/jobs/explore" variant="primary">
          Explore Jobs
        </ButtonLink>
      }
    >
      {dash.isPending && <Skeleton height="12rem" rounded />}
      {dash.isError && (
        <Message tone="error" title="Could not load Career Home">
          <p>{dash.error.message}</p>
        </Message>
      )}

      {data && (
        <>
          <div className={ui.statGrid}>
            <StatCard
              label="Career DNA Completion"
              value={`${data.completion.percent}%`}
              hint={`${data.completion.done} of ${data.completion.total} sections`}
            />
            <StatCard
              label="Skills Tracked"
              value={data.skillsSummary.total}
              hint={`${data.skillsSummary.evidenceLinked} with evidence · ${data.skillsSummary.verified} verified`}
            />
            <StatCard
              label="Applications"
              value={data.applicationsSummary.total}
              hint={`${data.savedJobsCount} saved · ${data.pendingInvitationsCount} invitation(s)`}
            />
            <StatCard
              label="Upcoming Interviews"
              value={data.upcomingInterviews.length}
              hint={
                data.developmentProgress.stepsTotal > 0
                  ? `Roadmap: ${data.developmentProgress.stepsDone}/${data.developmentProgress.stepsTotal} steps`
                  : 'No active roadmap yet'
              }
            />
          </div>

          <div className={ui.splitGrid}>
            <SectionCard
              title="Identity & Current Goal"
              subtitle={data.identity.headline || 'Add a headline in Career DNA'}
              action={
                <ButtonLink to="/jobs/career-dna" variant="secondary">
                  Open Career DNA
                </ButtonLink>
              }
            >
              <ProgressMeter
                value={data.completion.percent}
                label="Career DNA profile completion"
              />
              {data.primaryGoal ? (
                <div className={ui.itemBox}>
                  <strong>{data.primaryGoal.title}</strong>
                  <p className={ui.muted}>
                    Target role: {data.primaryGoal.targetRoleTitle}
                    {data.primaryGoal.horizonMonths
                      ? ` · ${data.primaryGoal.horizonMonths} month horizon`
                      : ''}
                  </p>
                </div>
              ) : (
                <p className={ui.muted}>
                  No active career goal yet. Set one in{' '}
                  <Link to="/jobs/career-twin">Career Twin</Link>.
                </p>
              )}
              {data.nextActions.length > 0 && (
                <div>
                  <p className={ui.muted} style={{ fontWeight: 600, marginBottom: '0.5rem' }}>
                    Recommended next actions
                  </p>
                  <ul className={ui.listStack}>
                    {data.nextActions.map(
                      (a: { title: string; description: string; to: string }) => (
                        <li key={a.title} className={ui.itemBox}>
                          <strong>
                            <Link to={a.to}>{a.title}</Link>
                          </strong>
                          <p className={ui.muted}>{a.description}</p>
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Notifications"
              subtitle={`${data.notifications.unreadCount} unread`}
              action={
                data.notifications.unreadCount > 0 ? (
                  <Button variant="secondary" onClick={() => markAll.mutate()}>
                    Mark all read
                  </Button>
                ) : undefined
              }
            >
              {data.notifications.items.length === 0 ? (
                <EmptyState
                  title="All caught up"
                  description="Updates on your applications, assessments, interviews, and invitations will appear here."
                />
              ) : (
                <ul className={ui.listStack}>
                  {data.notifications.items.map(
                    (n: {
                      id: string;
                      title: string;
                      body: string;
                      linkPath: string | null;
                      isRead: boolean;
                      createdAt: string;
                    }) => (
                      <li key={n.id} className={ui.itemBox}>
                        <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                          <strong>
                            {n.linkPath ? <Link to={n.linkPath}>{n.title}</Link> : n.title}
                          </strong>
                          <StatusBadge
                            status={n.isRead ? 'READ' : 'NEW'}
                            label={n.isRead ? 'Read' : 'Unread'}
                            tone={n.isRead ? 'neutral' : 'info'}
                          />
                        </div>
                        <p className={ui.muted}>{n.body}</p>
                        <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                          <span className={ui.muted}>{formatDate(n.createdAt)}</span>
                          {!n.isRead && (
                            <Button variant="secondary" onClick={() => markOne.mutate(n.id)}>
                              Mark read
                            </Button>
                          )}
                        </div>
                      </li>
                    ),
                  )}
                </ul>
              )}
            </SectionCard>
          </div>

          <div className={ui.splitGrid}>
            <SectionCard
              title="Recommended Opportunities"
              subtitle="Published opportunities retrieved live from PostgreSQL"
              action={
                <ButtonLink to="/jobs/explore" variant="secondary">
                  Browse all
                </ButtonLink>
              }
            >
              {data.recommendedJobs.length === 0 ? (
                <EmptyState
                  title="No opportunities published yet"
                  description="Published employer listings will appear here once available."
                />
              ) : (
                <ul className={ui.listStack}>
                  {data.recommendedJobs.map(
                    (j: {
                      id: string;
                      title: string;
                      employerName: string;
                      workArrangement: string;
                      employmentType: string;
                      locationCity: string | null;
                      locationState: string | null;
                      verificationStatus: string;
                      isDemo: boolean;
                    }) => (
                      <li key={j.id} className={ui.itemBox}>
                        <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                          <strong>
                            <Link to={`/jobs/explore/${j.id}`}>{j.title}</Link>
                          </strong>
                          <div className={ui.row}>
                            {j.isDemo && <StatusBadge status="DEMO" label="Demo" tone="demo" />}
                            <StatusBadge status={j.verificationStatus} />
                          </div>
                        </div>
                        <p className={ui.muted}>
                          {j.employerName} ·{' '}
                          {formatLocation(j.locationCity, j.locationState, j.workArrangement)} ·{' '}
                          {labelize(j.employmentType)}
                        </p>
                      </li>
                    ),
                  )}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              title="Upcoming Interviews & Recent Activity"
              action={
                <ButtonLink to="/jobs/applications" variant="secondary">
                  Command Center
                </ButtonLink>
              }
            >
              {data.upcomingInterviews.length === 0 ? (
                <p className={ui.muted}>No upcoming interviews scheduled yet.</p>
              ) : (
                <ul className={ui.listStack}>
                  {data.upcomingInterviews.map(
                    (iv: {
                      id: string;
                      title: string;
                      jobTitle: string;
                      employerName: string;
                      startsAt: string;
                      timezone: string;
                      mode: string;
                    }) => (
                      <li key={iv.id} className={ui.itemBox}>
                        <strong>{iv.title}</strong>
                        <p className={ui.muted}>
                          {iv.jobTitle} ({iv.employerName}) · {labelize(iv.mode)} ·{' '}
                          {formatDateTime(iv.startsAt, iv.timezone)}
                        </p>
                      </li>
                    ),
                  )}
                </ul>
              )}

              {data.recentActivity.length > 0 && (
                <div>
                  <p className={ui.muted} style={{ fontWeight: 600, margin: '0.5rem 0' }}>
                    Recent application events
                  </p>
                  <ul className={ui.listStack}>
                    {data.recentActivity.map(
                      (ev: {
                        id: string;
                        applicationId: string;
                        jobTitle: string;
                        newStatus: string;
                        occurredAt: string;
                      }) => (
                        <li
                          key={ev.id}
                          className={ui.row}
                          style={{ justifyContent: 'space-between' }}
                        >
                          <Link to={`/jobs/applications/${ev.applicationId}`}>{ev.jobTitle}</Link>
                          <div className={ui.row}>
                            <StatusBadge status={ev.newStatus} />
                            <span className={ui.muted}>{formatDate(ev.occurredAt)}</span>
                          </div>
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              )}
            </SectionCard>
          </div>

          <SectionCard
            title="Recommended Learning Resources"
            subtitle="Source: Fallback learning catalog (U Learn live integration not connected yet)"
            action={
              <ButtonLink to="/jobs/skill-gap" variant="secondary">
                Open Skill Gap Loop
              </ButtonLink>
            }
          >
            <div className={ui.splitGrid}>
              {data.recommendedLearning.map(
                (r: {
                  id: string;
                  title: string;
                  provider: string;
                  skillName: string | null;
                  level: string;
                  url: string;
                  description: string;
                  isFallbackCatalog: boolean;
                }) => (
                  <div key={r.id} className={ui.itemBox}>
                    <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                      <strong>{r.title}</strong>
                      {r.isFallbackCatalog && (
                        <StatusBadge status="DEMO" label="Fallback Catalog" tone="demo" />
                      )}
                    </div>
                    <p className={ui.muted}>
                      {r.provider} · {r.skillName ?? 'General'} · {labelize(r.level)}
                    </p>
                    <p className={ui.muted}>{r.description}</p>
                    <a href={r.url} target="_blank" rel="noopener noreferrer">
                      Open resource
                    </a>
                  </div>
                ),
              )}
            </div>
          </SectionCard>
        </>
      )}
    </CareerShell>
  );
}
