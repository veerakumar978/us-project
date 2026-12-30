import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import {
  createLearnCategory,
  getLearnAdminOverview,
  getLearnAuditLogs,
  getLearnCategories,
  getLearnInstructors,
  getPublishingRequests,
  reviewPublishingRequest,
  verifyLearnInstructor,
} from '../../../shared/api/learn';
import { LearnShell, learnStyles as ui } from '../components/LearnShell';

export function LearnAdminOverviewPage() {
  const ov = useQuery({ queryKey: ['learn', 'admin', 'overview'], queryFn: getLearnAdminOverview });
  const d = ov.data;
  return (
    <LearnShell
      workspace="admin"
      title="U LEARN Administration"
      subtitle="Content approval, instructor verification, categories and audit logs."
    >
      {ov.isError && (
        <Message tone="error" title="Admin access required">
          <p>{ov.error.message}</p>
        </Message>
      )}
      {d && (
        <div className={ui.stats}>
          <div className={ui.stat}>
            <span className={ui.statLabel}>Pending Approvals</span>
            <strong className={ui.statValue}>{d.pendingPublishingRequests}</strong>
          </div>
          <div className={ui.stat}>
            <span className={ui.statLabel}>Published Courses</span>
            <strong className={ui.statValue}>{d.publishedCourses}</strong>
          </div>
          <div className={ui.stat}>
            <span className={ui.statLabel}>Total Enrolments</span>
            <strong className={ui.statValue}>{d.totalEnrolments}</strong>
          </div>
          <div className={ui.stat}>
            <span className={ui.statLabel}>Pending Instructors</span>
            <strong className={ui.statValue}>{d.pendingInstructors}</strong>
          </div>
          <div className={ui.stat}>
            <span className={ui.statLabel}>Categories</span>
            <strong className={ui.statValue}>{d.totalCategories}</strong>
          </div>
        </div>
      )}
    </LearnShell>
  );
}

export function LearnAdminApprovalsPage() {
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const reqs = useQuery({
    queryKey: ['learn', 'admin', 'approvals'],
    queryFn: getPublishingRequests,
  });

  const revMut = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'APPROVED' | 'REJECTED' }) =>
      reviewPublishingRequest(
        id,
        decision,
        notes[id] || `Course ${decision.toLowerCase()} by admin.`,
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['learn', 'admin', 'approvals'] }),
  });

  return (
    <LearnShell workspace="admin" title="Course Publishing Approvals">
      <section className={ui.card}>
        <ul className={ui.stack}>
          {(reqs.data?.items ?? []).map((r) => (
            <li key={r.id} className={ui.box}>
              <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                <strong>
                  {r.courseTitle} — {r.instructorName}
                </strong>
                <span className={ui.badge}>{r.status}</span>
              </div>
              <p className={ui.muted}>{r.submissionNotes || 'Submitted for review.'}</p>
              {r.status === 'PENDING' && (
                <div className={ui.row}>
                  <input
                    className={ui.input}
                    placeholder="Review notes..."
                    value={notes[r.id] ?? ''}
                    onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
                  />
                  <Button onClick={() => revMut.mutate({ id: r.id, decision: 'APPROVED' })}>
                    Approve & Publish
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => revMut.mutate({ id: r.id, decision: 'REJECTED' })}
                  >
                    Reject
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </LearnShell>
  );
}

export function LearnAdminInstructorsPage() {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ['learn', 'admin', 'instructors'],
    queryFn: getLearnInstructors,
  });

  const vMut = useMutation({
    mutationFn: ({
      userId,
      status,
    }: {
      userId: string;
      status: 'VERIFIED' | 'REJECTED' | 'SUSPENDED';
    }) => verifyLearnInstructor(userId, status, `Status updated to ${status}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['learn', 'admin', 'instructors'] }),
  });

  return (
    <LearnShell workspace="admin" title="Instructor Verification">
      <section className={ui.card}>
        <ul className={ui.stack}>
          {(list.data?.items ?? []).map((i) => (
            <li key={i.userId} className={ui.box}>
              <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                <div>
                  <strong>{i.displayName}</strong>
                  <p className={ui.muted}>{i.expertiseSummary || i.qualifications || '—'}</p>
                </div>
                <span className={ui.badge}>{i.verificationStatus}</span>
              </div>
              <div className={ui.row}>
                <Button onClick={() => vMut.mutate({ userId: i.userId, status: 'VERIFIED' })}>
                  Verify
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => vMut.mutate({ userId: i.userId, status: 'SUSPENDED' })}
                >
                  Suspend
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </LearnShell>
  );
}

export function LearnAdminCategoriesPage() {
  const qc = useQueryClient();
  const cats = useQuery({ queryKey: ['learn', 'categories'], queryFn: getLearnCategories });
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');

  const addMut = useMutation({
    mutationFn: () => createLearnCategory({ slug, name }),
    onSuccess: () => {
      setSlug('');
      setName('');
      void qc.invalidateQueries({ queryKey: ['learn', 'categories'] });
    },
  });

  return (
    <LearnShell workspace="admin" title="Category Management">
      <section className={ui.card}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMut.mutate();
          }}
          className={ui.row}
        >
          <input
            className={ui.input}
            required
            placeholder="slug-name"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          />
          <input
            className={ui.input}
            required
            placeholder="Display name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit">Add Category</Button>
        </form>
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Slug</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {(cats.data?.items ?? []).map((c) => (
                <tr key={c.id}>
                  <td>{c.parentId ? `↳ ${c.name}` : <strong>{c.name}</strong>}</td>
                  <td>{c.slug}</td>
                  <td>{c.description || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </LearnShell>
  );
}

export function LearnAdminAuditPage() {
  const logs = useQuery({ queryKey: ['learn', 'admin', 'audit'], queryFn: getLearnAuditLogs });
  return (
    <LearnShell workspace="admin" title="U LEARN Audit Logs">
      <section className={ui.card}>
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
              {(logs.data?.items ?? []).map((e) => (
                <tr key={e.id}>
                  <td>{new Date(e.occurredAt).toLocaleString()}</td>
                  <td>
                    <strong>{e.action}</strong>
                  </td>
                  <td>{e.actorName ?? 'System'}</td>
                  <td>{e.detail ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </LearnShell>
  );
}
