import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '../../../../design-system/Button';
import { ButtonLink } from '../../../../design-system/ButtonLink';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Message } from '../../../../design-system/Message';
import {
  getDiscoverability,
  getMyInvitations,
  getSavedJobs,
  respondToInvitation,
  unsaveJob,
  updateDiscoverability,
} from '../../../../shared/api/career';
import { CareerShell } from '../../components/CareerShell';
import { formatDate, formatLocation, formatSalary, labelize } from '../../components/careerFormat';
import { careerStyles as ui, SectionCard, StatusBadge } from '../../components/CareerUi';

export function SavedAndInvitesPage() {
  const [params, setParams] = useSearchParams();
  const activeTab = params.get('tab') === 'invitations' ? 'invitations' : 'saved';
  const qc = useQueryClient();
  const [respNote, setRespNote] = useState('');

  const saved = useQuery({ queryKey: ['career', 'saved'], queryFn: getSavedJobs });
  const disc = useQuery({ queryKey: ['career', 'discoverability'], queryFn: getDiscoverability });
  const invites = useQuery({ queryKey: ['career', 'invitations'], queryFn: getMyInvitations });

  const removeMut = useMutation({
    mutationFn: unsaveJob,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'saved'] }),
  });

  const discMut = useMutation({
    mutationFn: (body: Record<string, unknown>) => updateDiscoverability(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'discoverability'] }),
  });

  const respondMut = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'ACCEPTED' | 'DECLINED' }) =>
      respondToInvitation(id, decision, respNote),
    onSuccess: () => {
      setRespNote('');
      void qc.invalidateQueries({ queryKey: ['career', 'invitations'] });
      void qc.invalidateQueries({ queryKey: ['career', 'dashboard'] });
    },
  });

  return (
    <CareerShell
      workspace="candidate"
      title="Saved Opportunities & Reverse Hiring"
      subtitle="Compare saved roles, control employer discoverability consent, and respond to invitations."
      action={
        <div className={ui.row}>
          <Button
            variant={activeTab === 'saved' ? 'primary' : 'secondary'}
            onClick={() => setParams({})}
          >
            Saved Jobs ({saved.data?.items.length ?? 0})
          </Button>
          <Button
            variant={activeTab === 'invitations' ? 'primary' : 'secondary'}
            onClick={() => setParams({ tab: 'invitations' })}
          >
            Reverse Hiring ({invites.data?.items.length ?? 0})
          </Button>
        </div>
      }
    >
      {activeTab === 'saved' && (
        <SectionCard title="Saved Opportunities">
          {saved.data && saved.data.items.length === 0 && (
            <EmptyState
              title="No saved opportunities yet"
              description="Bookmark roles while exploring to compare them here before applying."
              action={<ButtonLink to="/jobs/explore">Explore Jobs</ButtonLink>}
            />
          )}
          {saved.data && saved.data.items.length > 0 && (
            <div className={ui.tableWrap}>
              <table className={ui.table}>
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Employer</th>
                    <th>Location</th>
                    <th>Salary</th>
                    <th>Verification</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {saved.data.items.map((s) => (
                    <tr key={s.savedId}>
                      <td>
                        <Link to={`/jobs/explore/${s.job.id}`}>
                          <strong>{s.job.title}</strong>
                        </Link>
                      </td>
                      <td>{s.job.employerName}</td>
                      <td>
                        {formatLocation(
                          s.job.locationCity,
                          s.job.locationState,
                          s.job.workArrangement,
                        )}
                      </td>
                      <td>{formatSalary(s.job.salary)}</td>
                      <td>
                        <StatusBadge status={s.job.verificationStatus} />
                      </td>
                      <td>
                        <div className={ui.row}>
                          <ButtonLink to={`/jobs/explore/${s.job.id}`} variant="secondary">
                            {s.applied ? 'Applied' : 'View / Apply'}
                          </ButtonLink>
                          <Button variant="secondary" onClick={() => removeMut.mutate(s.job.id)}>
                            Remove
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      )}

      {activeTab === 'invitations' && (
        <>
          {disc.data && (
            <SectionCard
              title="Discoverability & Consent Controls"
              subtitle="Privacy by default: private profiles are never exposed to employers"
            >
              <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                <div>
                  <strong>
                    Employer Discovery:{' '}
                    {disc.data.isDiscoverable ? 'Enabled (Consent recorded)' : 'Disabled (Private)'}
                  </strong>
                  {disc.data.consentRecordedAt && (
                    <p className={ui.muted}>
                      Consent recorded: {formatDate(disc.data.consentRecordedAt)} (
                      {disc.data.consentVersion})
                    </p>
                  )}
                </div>
                <Button
                  variant={disc.data.isDiscoverable ? 'secondary' : 'primary'}
                  onClick={() => discMut.mutate({ isDiscoverable: !disc.data.isDiscoverable })}
                >
                  {disc.data.isDiscoverable ? 'Disable Discoverability' : 'Enable Discoverability'}
                </Button>
              </div>
            </SectionCard>
          )}

          <SectionCard title="Employer Invitations">
            {invites.data && invites.data.items.length === 0 && (
              <EmptyState
                title="No invitations yet"
                description="When employers invite you based on your permitted profile, you can accept or decline here."
              />
            )}
            {invites.isError && (
              <Message tone="error" title="Could not load invitations">
                <p>{invites.error.message}</p>
              </Message>
            )}
            <ul className={ui.listStack}>
              {(invites.data?.items ?? []).map((inv) => (
                <li key={inv.id} className={ui.itemBox}>
                  <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <div>
                      <strong>{inv.employer.name}</strong>
                      {inv.job && <span className={ui.muted}> · {inv.job.title}</span>}
                    </div>
                    <StatusBadge status={inv.status} />
                  </div>
                  <p style={{ margin: 0 }}>{inv.message}</p>
                  <p className={ui.muted}>
                    Received {formatDate(inv.createdAt)} · Employer status:{' '}
                    {labelize(inv.employer.verificationStatus)}
                  </p>
                  {inv.status === 'PENDING' && (
                    <div className={ui.row}>
                      <input
                        className={ui.input}
                        placeholder="Optional response note..."
                        value={respNote}
                        onChange={(e) => setRespNote(e.target.value)}
                      />
                      <Button
                        onClick={() => respondMut.mutate({ id: inv.id, decision: 'ACCEPTED' })}
                      >
                        Accept
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => respondMut.mutate({ id: inv.id, decision: 'DECLINED' })}
                      >
                        Decline
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </SectionCard>
        </>
      )}
    </CareerShell>
  );
}
