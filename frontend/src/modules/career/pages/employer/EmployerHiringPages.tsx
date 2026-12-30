import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Button } from '../../../../design-system/Button';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Message } from '../../../../design-system/Message';
import {
  addEmployerInternalNote,
  changeApplicationStage,
  compareEmployerCandidates,
  type ComparisonMatrixResult,
  discoverCandidates,
  getEmployerApplication,
  getEmployerApplications,
  getEmployerInvitations,
  sendEmployerInvitation,
} from '../../../../shared/api/career';
import { CareerShell } from '../../components/CareerShell';
import { formatDate, formatDateTime, labelize } from '../../components/careerFormat';
import { careerStyles as ui, SectionCard, StatusBadge } from '../../components/CareerUi';
import { EmployerOrgPicker } from './EmployerCorePages';
import { useActiveEmployer } from './useActiveEmployer';

const STAGES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'ASSESSMENT',
  'INTERVIEW',
  'SELECTED',
  'REJECTED',
];

export function HiringPipelinePage() {
  const qc = useQueryClient();
  const { employers, active, select } = useActiveEmployer();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');

  const apps = useQuery({
    queryKey: ['career', 'emp-apps', active?.id, status, q],
    queryFn: () =>
      getEmployerApplications(active!.id, { status: status || undefined, q: q || undefined }),
    enabled: Boolean(active?.id),
  });

  const stageMut = useMutation({
    mutationFn: ({ appId, next }: { appId: string; next: string }) =>
      changeApplicationStage(active!.id, appId, next, `Moved to ${labelize(next)}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'emp-apps', active?.id] }),
  });

  return (
    <CareerShell
      workspace="employer"
      title="Hiring Pipeline"
      subtitle="Review applicants, advance stages, and trigger real-time candidate status updates."
      action={
        active ? (
          <EmployerOrgPicker employers={employers} activeId={active.id} onChange={select} />
        ) : undefined
      }
    >
      <SectionCard
        title={`Applications (${apps.data?.items.length ?? 0})`}
        action={
          <div className={ui.row}>
            <input
              className={ui.input}
              placeholder="Search candidate, job, ref..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select
              className={ui.select}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All stages</option>
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {labelize(s)}
                </option>
              ))}
            </select>
          </div>
        }
      >
        {apps.data && apps.data.items.length === 0 && (
          <EmptyState
            title="No applications match"
            description="New submissions for your organization's jobs will appear here."
          />
        )}
        {(apps.data?.items ?? []).length > 0 && (
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Candidate</th>
                  <th>Job</th>
                  <th>Stage</th>
                  <th>Proof Summary</th>
                  <th>Review</th>
                </tr>
              </thead>
              <tbody>
                {apps.data!.items.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.referenceCode}</strong>
                    </td>
                    <td>{a.candidate.displayName}</td>
                    <td>{a.job.title}</td>
                    <td>
                      <select
                        className={ui.select}
                        aria-label={`Stage for ${a.candidate.displayName}`}
                        value={a.status}
                        onChange={(e) => stageMut.mutate({ appId: a.id, next: e.target.value })}
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>
                            {labelize(s)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      {a.matchSummary ? (
                        <span className={ui.muted}>
                          {a.matchSummary.supported ?? 0} supported · {a.matchSummary.missing ?? 0}{' '}
                          missing
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <Link to={`/employer/pipeline/${a.id}`}>Open review</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </CareerShell>
  );
}

export function EmployerApplicationDetailPage() {
  const { appId = '' } = useParams();
  const qc = useQueryClient();
  const { active } = useActiveEmployer();
  const [note, setNote] = useState('');
  const [stageReason, setStageReason] = useState('');

  const detail = useQuery({
    queryKey: ['career', 'emp-app', active?.id, appId],
    queryFn: () => getEmployerApplication(active!.id, appId),
    enabled: Boolean(active?.id && appId),
  });

  const refresh = () =>
    qc.invalidateQueries({ queryKey: ['career', 'emp-app', active?.id, appId] });

  const stageMut = useMutation({
    mutationFn: (next: string) => changeApplicationStage(active!.id, appId, next, stageReason),
    onSuccess: () => {
      setStageReason('');
      void refresh();
    },
  });

  const noteMut = useMutation({
    mutationFn: () => addEmployerInternalNote(active!.id, appId, note),
    onSuccess: () => {
      setNote('');
      void refresh();
    },
  });

  const a = detail.data;

  return (
    <CareerShell
      workspace="employer"
      title={a ? `${a.profileSnapshot.displayName} (${a.referenceCode})` : 'Applicant Review'}
      subtitle={a ? `Applied for ${a.job.title}` : undefined}
      action={<Link to="/employer/pipeline">Back to Pipeline</Link>}
    >
      {a && (
        <>
          <SectionCard title="Pipeline Stage Control" action={<StatusBadge status={a.status} />}>
            <div className={ui.row}>
              <input
                className={ui.input}
                placeholder="Optional reason for status change..."
                value={stageReason}
                onChange={(e) => setStageReason(e.target.value)}
              />
              {STAGES.map((s) => (
                <Button
                  key={s}
                  variant={a.status === s ? 'primary' : 'secondary'}
                  onClick={() => stageMut.mutate(s)}
                >
                  {labelize(s)}
                </Button>
              ))}
            </div>
          </SectionCard>

          <div className={ui.splitGrid}>
            <SectionCard title="Profile & Shared Evidence Snapshot">
              <p style={{ margin: 0 }}>
                <strong>{a.profileSnapshot.headline}</strong>
              </p>
              <p className={ui.muted}>{a.profileSnapshot.summary || 'No summary provided.'}</p>
              {a.coverNote && (
                <p className={ui.itemBox}>
                  <strong>Cover note:</strong> {a.coverNote}
                </p>
              )}
              <ul className={ui.listStack}>
                {a.sharedEvidence.map((ev) => (
                  <li key={ev.id} className={ui.itemBox}>
                    <strong>{ev.title}</strong>
                    {ev.evidenceUrl && (
                      <a href={ev.evidenceUrl} target="_blank" rel="noopener noreferrer">
                        {ev.evidenceUrl}
                      </a>
                    )}
                    {ev.contributionNote && <p className={ui.muted}>{ev.contributionNote}</p>}
                  </li>
                ))}
              </ul>
            </SectionCard>

            <SectionCard
              title="Employer Internal Notes"
              subtitle="Strictly confidential — never exposed to candidates"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (note.trim()) noteMut.mutate();
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
              >
                <textarea
                  className={ui.textarea}
                  placeholder="Add hiring team note..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <Button type="submit">Add Internal Note</Button>
              </form>
              <ul className={ui.listStack}>
                {a.internalNotes.map((n) => (
                  <li key={n.id} className={ui.itemBox}>
                    <p style={{ margin: 0 }}>{n.body}</p>
                    <span className={ui.muted}>
                      {n.authorName ?? 'Team'} · {formatDateTime(n.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          </div>
        </>
      )}
    </CareerShell>
  );
}

export function CandidateComparisonPage() {
  const { active } = useActiveEmployer();
  const [selected, setSelected] = useState<string[]>([]);
  const [comparison, setComparison] = useState<ComparisonMatrixResult | null>(null);

  const apps = useQuery({
    queryKey: ['career', 'emp-apps', active?.id, 'compare'],
    queryFn: () => getEmployerApplications(active!.id),
    enabled: Boolean(active?.id),
  });

  const compareMut = useMutation({
    mutationFn: () => compareEmployerCandidates(active!.id, selected),
    onSuccess: (res) => setComparison(res),
  });

  return (
    <CareerShell
      workspace="employer"
      title="Candidate Comparison"
      subtitle="Structured side-by-side comparison — missing data is never treated as a negative assessment."
    >
      <SectionCard title="Select 2–4 Applicants">
        <div className={ui.formGrid}>
          {(apps.data?.items ?? []).map((a) => (
            <label key={a.id} className={ui.itemBox} style={{ cursor: 'pointer' }}>
              <div className={ui.row}>
                <input
                  type="checkbox"
                  checked={selected.includes(a.id)}
                  onChange={(e) => {
                    if (e.target.checked && selected.length < 4) setSelected((s) => [...s, a.id]);
                    else if (!e.target.checked) setSelected((s) => s.filter((id) => id !== a.id));
                  }}
                />
                <strong>{a.candidate.displayName}</strong>
              </div>
              <span className={ui.muted}>
                {a.job.title} ({a.referenceCode})
              </span>
            </label>
          ))}
        </div>
        <Button disabled={selected.length < 2} onClick={() => compareMut.mutate()}>
          Compare Selected ({selected.length})
        </Button>
      </SectionCard>

      {comparison && (
        <SectionCard title="Side-by-Side Matrix">
          <p className={ui.disclaimer}>{comparison.disclaimer}</p>
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Job</th>
                  <th>Stage</th>
                  <th>Years Exp</th>
                  <th>Skills Snapshot</th>
                  <th>Proof Summary</th>
                </tr>
              </thead>
              <tbody>
                {comparison.items.map((item) => (
                  <tr key={item.applicationId}>
                    <td>
                      <strong>{item.profileSnapshot.displayName}</strong>
                    </td>
                    <td>{item.jobTitle}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>{item.profileSnapshot.yearsExperience ?? 'Not provided'}</td>
                    <td>
                      {(item.profileSnapshot.skills ?? [])
                        .map((s) => `${s.name} (${labelize(s.evidenceStatus)})`)
                        .join(', ') || 'Not provided'}
                    </td>
                    <td>
                      {item.matchEvaluation
                        ? `${item.matchEvaluation.summary.supported} supported, ${item.matchEvaluation.summary.missing} missing`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}
    </CareerShell>
  );
}

export function TalentDiscoveryPage() {
  const qc = useQueryClient();
  const { employers, active, select } = useActiveEmployer();
  const [q, setQ] = useState('');
  const [inviteCandId, setInviteCandId] = useState('');
  const [inviteMsg, setInviteMsg] = useState('');

  const cands = useQuery({
    queryKey: ['career', 'discover', active?.id, q],
    queryFn: () => discoverCandidates(active!.id, q ? { q } : {}),
    enabled: Boolean(active?.id),
  });
  const invites = useQuery({
    queryKey: ['career', 'emp-invites', active?.id],
    queryFn: () => getEmployerInvitations(active!.id),
    enabled: Boolean(active?.id),
  });

  const sendMut = useMutation({
    mutationFn: () =>
      sendEmployerInvitation(active!.id, { candidateId: inviteCandId, message: inviteMsg }),
    onSuccess: () => {
      setInviteCandId('');
      setInviteMsg('');
      void qc.invalidateQueries({ queryKey: ['career', 'emp-invites', active?.id] });
    },
  });

  return (
    <CareerShell
      workspace="employer"
      title="Talent Discovery & Reverse Hiring"
      subtitle="Shows ONLY candidates who explicitly enabled discoverability consent."
      action={
        active ? (
          <EmployerOrgPicker employers={employers} activeId={active.id} onChange={select} />
        ) : undefined
      }
    >
      <SectionCard
        title="Discoverable Candidates"
        action={
          <input
            className={ui.input}
            placeholder="Search by name, headline, role..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        }
      >
        {(cands.data?.items ?? []).length === 0 && (
          <EmptyState
            title="No discoverable candidates found"
            description="Private profiles remain hidden until candidates opt in from Reverse Hiring controls."
          />
        )}
        <ul className={ui.listStack}>
          {(cands.data?.items ?? []).map((c) => (
            <li key={c.candidateId} className={ui.itemBox}>
              <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                <div>
                  <strong>{c.displayName}</strong>
                  {c.headline && <p className={ui.muted}>{c.headline}</p>}
                </div>
                <Button variant="secondary" onClick={() => setInviteCandId(c.candidateId)}>
                  Send Invitation
                </Button>
              </div>
              <div className={ui.row}>
                {(c.skills ?? []).map((s) => (
                  <StatusBadge key={s.id} status={s.evidenceStatus} label={s.name} />
                ))}
              </div>
              {inviteCandId === c.candidateId && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendMut.mutate();
                  }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    marginTop: '0.5rem',
                  }}
                >
                  <textarea
                    className={ui.textarea}
                    required
                    minLength={10}
                    placeholder="Personalize your invitation message (min 10 chars)..."
                    value={inviteMsg}
                    onChange={(e) => setInviteMsg(e.target.value)}
                  />
                  {sendMut.isError && (
                    <Message tone="error" title="Failed">
                      <p>{sendMut.error.message}</p>
                    </Message>
                  )}
                  <div className={ui.row}>
                    <Button type="submit">Send Invitation</Button>
                    <Button variant="secondary" onClick={() => setInviteCandId('')}>
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="Sent Invitations">
        {(invites.data?.items ?? []).length === 0 ? (
          <p className={ui.muted}>No invitations sent yet.</p>
        ) : (
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Status</th>
                  <th>Sent</th>
                  <th>Response</th>
                </tr>
              </thead>
              <tbody>
                {invites.data!.items.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <strong>{inv.candidateName}</strong>
                    </td>
                    <td>
                      <StatusBadge status={inv.status} />
                    </td>
                    <td>{formatDate(inv.createdAt)}</td>
                    <td>{inv.responseNote || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </CareerShell>
  );
}
