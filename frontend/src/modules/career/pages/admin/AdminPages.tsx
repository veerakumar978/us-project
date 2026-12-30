import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Message } from '../../../../design-system/Message';
import {
  changeAdminUserRole,
  getAdminAuditLogs,
  getAdminEmployers,
  getAdminEvidence,
  getAdminJobs,
  getAdminOverview,
  getAdminReports,
  getAdminUsers,
  moderateAdminJob,
  resolveAdminReport,
  reviewAdminEmployer,
  reviewAdminEvidence,
} from '../../../../shared/api/career';
import { CareerShell } from '../../components/CareerShell';
import { formatDateTime, labelize } from '../../components/careerFormat';
import { careerStyles as ui, SectionCard, StatCard, StatusBadge } from '../../components/CareerUi';

export function AdminOverviewPage() {
  const ov = useQuery({ queryKey: ['career', 'admin', 'overview'], queryFn: getAdminOverview });
  const d = ov.data;
  return (
    <CareerShell
      workspace="admin"
      title="Platform Administration Overview"
      subtitle="Protected verification, moderation, role governance and audit workspace."
    >
      {ov.isError && (
        <Message tone="error" title="Administrator access required">
          <p>{ov.error.message}</p>
        </Message>
      )}
      {d && (
        <div className={ui.statGrid}>
          <StatCard label="Pending Employers" value={d.pendingEmployers} />
          <StatCard label="Pending Evidence Reviews" value={d.pendingEvidenceReviews} />
          <StatCard label="Open Moderation Reports" value={d.openReports} />
          <StatCard label="Total Jobs" value={d.totalJobs} />
          <StatCard label="Audit Events" value={d.totalAuditEvents} />
        </div>
      )}
    </CareerShell>
  );
}

export function AdminVerificationsPage() {
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const emps = useQuery({ queryKey: ['career', 'admin', 'employers'], queryFn: getAdminEmployers });
  const evs = useQuery({ queryKey: ['career', 'admin', 'evidence'], queryFn: getAdminEvidence });

  const empMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      reviewAdminEmployer(id, {
        newStatus: status,
        domainChecked: status === 'VERIFIED',
        detailsReviewed: true,
        notes: notes[id] || `Reviewed as ${status}`,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'admin', 'employers'] }),
  });

  const evMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      reviewAdminEvidence(id, {
        newStatus: status,
        notes: notes[id] || `Evidence marked ${status}`,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'admin', 'evidence'] }),
  });

  return (
    <CareerShell
      workspace="admin"
      title="Verifications"
      subtitle="Every status change writes an append-only verification review and audit event."
    >
      <SectionCard title="Employer Verifications">
        <ul className={ui.listStack}>
          {(emps.data?.items ?? []).map((e) => (
            <li key={e.id} className={ui.itemBox}>
              <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                <div>
                  <strong>{e.name}</strong>
                  <p className={ui.muted}>
                    {e.websiteUrl || 'No website'} · {e.industry || 'General'}
                  </p>
                </div>
                <StatusBadge status={e.verificationStatus} />
              </div>
              <div className={ui.row}>
                <input
                  className={ui.input}
                  placeholder="Review notes..."
                  value={notes[e.id] ?? ''}
                  onChange={(ev) => setNotes((n) => ({ ...n, [e.id]: ev.target.value }))}
                />
                <Button onClick={() => empMut.mutate({ id: e.id, status: 'VERIFIED' })}>
                  Verify
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => empMut.mutate({ id: e.id, status: 'EMPLOYER_REVIEWED' })}
                >
                  Reviewed
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => empMut.mutate({ id: e.id, status: 'SUSPENDED' })}
                >
                  Suspend
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="Skill Evidence Review Queue">
        {(evs.data?.items ?? []).length === 0 ? (
          <p className={ui.muted}>No skill evidence currently submitted for review.</p>
        ) : (
          <ul className={ui.listStack}>
            {evs.data!.items.map((ev) => (
              <li key={ev.id} className={ui.itemBox}>
                <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                  <span>
                    <strong>{ev.candidateName}</strong> — {ev.skillName}: {ev.title}
                  </span>
                  <StatusBadge status={ev.reviewStatus} />
                </div>
                {ev.evidenceUrl && (
                  <a href={ev.evidenceUrl} target="_blank" rel="noopener noreferrer">
                    {ev.evidenceUrl}
                  </a>
                )}
                <div className={ui.row}>
                  <input
                    className={ui.input}
                    placeholder="Verification notes..."
                    value={notes[ev.id] ?? ''}
                    onChange={(e) => setNotes((n) => ({ ...n, [ev.id]: e.target.value }))}
                  />
                  <Button onClick={() => evMut.mutate({ id: ev.id, status: 'VERIFIED' })}>
                    Verify
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => evMut.mutate({ id: ev.id, status: 'REVIEWED' })}
                  >
                    Mark Reviewed
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => evMut.mutate({ id: ev.id, status: 'REJECTED' })}
                  >
                    Reject
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </CareerShell>
  );
}

export function AdminJobsPage() {
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const jobs = useQuery({ queryKey: ['career', 'admin', 'jobs'], queryFn: getAdminJobs });

  const modMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      moderateAdminJob(id, { action, notes: notes[id] || `Admin action: ${action}` }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'admin', 'jobs'] }),
  });

  return (
    <CareerShell workspace="admin" title="Job Moderation">
      <SectionCard title={`All Listings (${jobs.data?.items.length ?? 0})`}>
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>Job</th>
                <th>Employer</th>
                <th>Status</th>
                <th>Verification</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(jobs.data?.items ?? []).map((j) => (
                <tr key={j.id}>
                  <td>
                    <strong>{j.title}</strong>
                  </td>
                  <td>{j.employerName}</td>
                  <td>
                    <StatusBadge status={j.status} />
                  </td>
                  <td>
                    <StatusBadge status={j.verificationStatus} />
                  </td>
                  <td>
                    <div className={ui.row}>
                      <input
                        className={ui.input}
                        placeholder="Notes..."
                        style={{ width: '9rem' }}
                        value={notes[j.id] ?? ''}
                        onChange={(e) => setNotes((n) => ({ ...n, [j.id]: e.target.value }))}
                      />
                      <Button
                        variant="secondary"
                        onClick={() => modMut.mutate({ id: j.id, action: 'CONFIRM_DETAILS' })}
                      >
                        Confirm
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => modMut.mutate({ id: j.id, action: 'SUSPEND' })}
                      >
                        Suspend
                      </Button>
                      {j.status === 'SUSPENDED' && (
                        <Button
                          variant="secondary"
                          onClick={() => modMut.mutate({ id: j.id, action: 'RESTORE' })}
                        >
                          Restore
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </CareerShell>
  );
}

export function AdminReportsPage() {
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const reports = useQuery({ queryKey: ['career', 'admin', 'reports'], queryFn: getAdminReports });

  const resMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      resolveAdminReport(id, { status, resolutionNotes: notes[id] || `Resolved as ${status}` }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'admin', 'reports'] }),
  });

  return (
    <CareerShell workspace="admin" title="Moderation Reports & Abuse Queue">
      <SectionCard title={`Reports (${reports.data?.items.length ?? 0})`}>
        {(reports.data?.items ?? []).length === 0 ? (
          <p className={ui.muted}>No moderation reports submitted yet.</p>
        ) : (
          <ul className={ui.listStack}>
            {reports.data!.items.map((r) => (
              <li key={r.id} className={ui.itemBox}>
                <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                  <strong>
                    {labelize(r.targetType)} · {labelize(r.reasonCode)}
                  </strong>
                  <StatusBadge status={r.status} />
                </div>
                <p style={{ margin: 0 }}>{r.description}</p>
                <p className={ui.muted}>
                  Reported by {r.reporterName ?? 'User'} · {formatDateTime(r.createdAt)}
                </p>
                <div className={ui.row}>
                  <input
                    className={ui.input}
                    placeholder="Resolution notes..."
                    value={notes[r.id] ?? ''}
                    onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
                  />
                  <Button onClick={() => resMut.mutate({ id: r.id, status: 'ACTION_TAKEN' })}>
                    Action Taken
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => resMut.mutate({ id: r.id, status: 'DISMISSED' })}
                  >
                    Dismiss
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </CareerShell>
  );
}

export function AdminRolesPage() {
  const qc = useQueryClient();
  const users = useQuery({ queryKey: ['career', 'admin', 'users'], queryFn: getAdminUsers });

  const roleMut = useMutation({
    mutationFn: ({
      id,
      roleCode,
      action,
    }: {
      id: string;
      roleCode: string;
      action: 'GRANT' | 'REVOKE';
    }) => changeAdminUserRole(id, { roleCode, action }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'admin', 'users'] }),
  });

  return (
    <CareerShell workspace="admin" title="Role & Permission Management">
      <SectionCard title="Platform Accounts">
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Roles</th>
                <th>Recruiter Role</th>
              </tr>
            </thead>
            <tbody>
              {(users.data?.items ?? []).map((u) => {
                const hasRec = u.roles.some((r: { code: string }) => r.code === 'RECRUITER');
                return (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.displayName}</strong>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <div className={ui.row}>
                        {u.roles.map((r: { code: string }) => (
                          <StatusBadge
                            key={r.code}
                            status="ROLE"
                            label={labelize(r.code)}
                            tone="info"
                          />
                        ))}
                      </div>
                    </td>
                    <td>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          roleMut.mutate({
                            id: u.id,
                            roleCode: 'RECRUITER',
                            action: hasRec ? 'REVOKE' : 'GRANT',
                          })
                        }
                      >
                        {hasRec ? 'Revoke Recruiter' : 'Grant Recruiter'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </CareerShell>
  );
}

export function AdminAuditPage() {
  const logs = useQuery({ queryKey: ['career', 'admin', 'audit'], queryFn: getAdminAuditLogs });
  return (
    <CareerShell
      workspace="admin"
      title="Audit Logs & Verification History"
      subtitle="Append-only PostgreSQL records. Updates and deletes are revoked from the application DB role."
    >
      <SectionCard title="Verification History">
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>When</th>
                <th>Subject</th>
                <th>Change</th>
                <th>Reviewer</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {(logs.data?.verificationHistory ?? []).map((v) => (
                <tr key={v.id}>
                  <td>{formatDateTime(v.reviewedAt)}</td>
                  <td>{labelize(v.subjectType)}</td>
                  <td>
                    {v.previousStatus ?? '—'} → <strong>{v.newStatus}</strong>
                  </td>
                  <td>{v.reviewerName ?? 'System'}</td>
                  <td>{v.reviewNotes ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard title="Platform Audit Events">
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>When</th>
                <th>Action</th>
                <th>Actor</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {(logs.data?.auditEvents ?? []).map((e) => (
                <tr key={e.id}>
                  <td>{formatDateTime(e.occurredAt)}</td>
                  <td>
                    <strong>{e.action}</strong>
                  </td>
                  <td>{e.actorName ?? 'Anonymous'}</td>
                  <td>{e.detail ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </CareerShell>
  );
}
