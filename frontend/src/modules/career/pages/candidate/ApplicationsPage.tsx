import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Button } from '../../../../design-system/Button';
import { ButtonLink } from '../../../../design-system/ButtonLink';
import { EmptyState } from '../../../../design-system/EmptyState';
import { Message } from '../../../../design-system/Message';
import { Skeleton } from '../../../../design-system/Skeleton';
import {
  addAppReminder,
  addCandidateNote,
  deleteCandidateNote,
  getMyApplication,
  getMyApplications,
  submitAssessment,
  toggleAppReminder,
  withdrawApplication,
} from '../../../../shared/api/career';
import { CareerShell } from '../../components/CareerShell';
import { formatDate, formatDateTime, labelize } from '../../components/careerFormat';
import { careerStyles as ui, SectionCard, StatusBadge } from '../../components/CareerUi';

export function ApplicationsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const apps = useQuery({
    queryKey: ['career', 'applications', statusFilter],
    queryFn: () => getMyApplications(statusFilter || undefined),
  });

  return (
    <CareerShell
      workspace="candidate"
      title="Application Command Center"
      subtitle="Track every submitted application, timeline update, assessment, interview and private preparation note."
      action={<ButtonLink to="/jobs/explore">Find more jobs</ButtonLink>}
    >
      <SectionCard
        title="Submitted Applications"
        action={
          <select
            className={ui.select}
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            {[
              'SUBMITTED',
              'UNDER_REVIEW',
              'SHORTLISTED',
              'ASSESSMENT',
              'INTERVIEW',
              'SELECTED',
              'REJECTED',
              'WITHDRAWN',
            ].map((s) => (
              <option key={s} value={s}>
                {labelize(s)}
              </option>
            ))}
          </select>
        }
      >
        {apps.isPending && <Skeleton height="10rem" rounded />}
        {apps.isError && (
          <Message tone="error" title="Could not load applications">
            <p>{apps.error.message}</p>
          </Message>
        )}
        {apps.data && apps.data.items.length === 0 && (
          <EmptyState
            title="No applications yet"
            description="When you apply to a role, you will receive a reference code and live status timeline here."
            action={<ButtonLink to="/jobs/explore">Explore Jobs</ButtonLink>}
          />
        )}
        {apps.data && apps.data.items.length > 0 && (
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Job</th>
                  <th>Employer</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {apps.data.items.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.referenceCode}</strong>
                    </td>
                    <td>{a.job.title}</td>
                    <td>{a.job.employerName}</td>
                    <td>
                      <StatusBadge status={a.status} />
                    </td>
                    <td>{formatDate(a.submittedAt)}</td>
                    <td>
                      <Link to={`/jobs/applications/${a.id}`}>Open timeline</Link>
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

export function ApplicationDetailPage() {
  const { appId = '' } = useParams();
  const qc = useQueryClient();
  const [noteBody, setNoteBody] = useState('');
  const [remDate, setRemDate] = useState('');
  const [remNote, setRemNote] = useState('');
  const [asmtText, setAsmtText] = useState('');
  const [asmtUrl, setAsmtUrl] = useState('');

  const detail = useQuery({
    queryKey: ['career', 'application', appId],
    queryFn: () => getMyApplication(appId),
    enabled: Boolean(appId),
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ['career', 'application', appId] });

  const withdrawMut = useMutation({
    mutationFn: () => withdrawApplication(appId, 'Withdrawn by candidate from Command Center'),
    onSuccess: refresh,
  });
  const noteMut = useMutation({
    mutationFn: () => addCandidateNote(appId, noteBody),
    onSuccess: () => {
      setNoteBody('');
      void refresh();
    },
  });
  const delNoteMut = useMutation({
    mutationFn: (noteId: string) => deleteCandidateNote(appId, noteId),
    onSuccess: refresh,
  });
  const remMut = useMutation({
    mutationFn: () => addAppReminder(appId, new Date(remDate).toISOString(), remNote),
    onSuccess: () => {
      setRemDate('');
      setRemNote('');
      void refresh();
    },
  });
  const toggleRemMut = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => toggleAppReminder(appId, id, done),
    onSuccess: refresh,
  });
  const submitAsmtMut = useMutation({
    mutationFn: (assignmentId: string) =>
      submitAssessment(assignmentId, { responseText: asmtText, artifactUrl: asmtUrl }),
    onSuccess: () => {
      setAsmtText('');
      setAsmtUrl('');
      void refresh();
    },
  });

  const a = detail.data;

  return (
    <CareerShell
      workspace="candidate"
      title={a ? `${a.job.title} (${a.referenceCode})` : 'Application Details'}
      subtitle={a ? `${a.job.employerName} · Submitted ${formatDate(a.submittedAt)}` : undefined}
      action={
        <ButtonLink to="/jobs/applications" variant="secondary">
          All Applications
        </ButtonLink>
      }
    >
      {detail.isPending && <Skeleton height="14rem" rounded />}
      {detail.isError && (
        <Message tone="error" title="Could not load application">
          <p>{detail.error.message}</p>
        </Message>
      )}

      {a && (
        <>
          <SectionCard
            title="Current Status & Timeline"
            action={
              <div className={ui.row}>
                <StatusBadge status={a.status} />
                {a.status !== 'WITHDRAWN' && (
                  <Button variant="secondary" onClick={() => withdrawMut.mutate()}>
                    Withdraw
                  </Button>
                )}
              </div>
            }
          >
            <ul className={ui.listStack}>
              {a.timeline.map(
                (t: {
                  id: string;
                  newStatus: string;
                  actorScope: string;
                  reason: string | null;
                  occurredAt: string;
                }) => (
                  <li key={t.id} className={ui.itemBox}>
                    <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                      <StatusBadge status={t.newStatus} />
                      <span className={ui.muted}>
                        {labelize(t.actorScope)} · {formatDateTime(t.occurredAt)}
                      </span>
                    </div>
                    {t.reason && <p className={ui.muted}>{t.reason}</p>}
                  </li>
                ),
              )}
            </ul>
          </SectionCard>

          <div className={ui.splitGrid}>
            <SectionCard title="Scheduled Interviews">
              {a.interviews.length === 0 ? (
                <p className={ui.muted}>No interviews scheduled yet.</p>
              ) : (
                <ul className={ui.listStack}>
                  {a.interviews.map((iv) => (
                    <li key={iv.id} className={ui.itemBox}>
                      <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                        <strong>{iv.title}</strong>
                        <StatusBadge status={iv.status} />
                      </div>
                      <p className={ui.muted}>
                        {labelize(iv.mode)} · {formatDateTime(iv.startsAt, iv.timezone)}
                      </p>
                      {iv.locationOrLink && (
                        <p className={ui.muted}>Join / Location: {iv.locationOrLink}</p>
                      )}
                      {iv.instructions && <p className={ui.muted}>{iv.instructions}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard title="Assigned Assessments">
              {a.assessments.length === 0 ? (
                <p className={ui.muted}>No assessments assigned yet.</p>
              ) : (
                <ul className={ui.listStack}>
                  {a.assessments.map((asmt) => (
                    <li key={asmt.assignmentId} className={ui.itemBox}>
                      <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                        <strong>{asmt.title}</strong>
                        <StatusBadge status={asmt.status} />
                      </div>
                      <p className={ui.muted}>{asmt.instructions}</p>
                      <p className={ui.muted}>Due: {formatDateTime(asmt.deadlineAt)}</p>
                      {asmt.review && (
                        <Message
                          tone="info"
                          title={`Reviewed: ${labelize(asmt.review.outcomeLabel)}`}
                        >
                          <p>{asmt.review.feedbackText}</p>
                        </Message>
                      )}
                      {!asmt.review && asmt.status !== 'CANCELLED' && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            submitAsmtMut.mutate(asmt.assignmentId);
                          }}
                          style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
                        >
                          <textarea
                            className={ui.textarea}
                            placeholder="Response summary..."
                            value={asmtText}
                            onChange={(e) => setAsmtText(e.target.value)}
                          />
                          <input
                            className={ui.input}
                            type="url"
                            placeholder="Submission link (https://...)"
                            value={asmtUrl}
                            onChange={(e) => setAsmtUrl(e.target.value)}
                          />
                          <Button type="submit">
                            {asmt.submission ? 'Update Submission' : 'Submit Assessment'}
                          </Button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          <div className={ui.splitGrid}>
            <SectionCard
              title="Private Preparation Notes"
              subtitle="Only you can see these notes — never shared with employers"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (noteBody.trim()) noteMut.mutate();
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
              >
                <textarea
                  className={ui.textarea}
                  placeholder="Write interview prep notes or follow-up questions..."
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                />
                <Button type="submit">Save Private Note</Button>
              </form>
              <ul className={ui.listStack}>
                {a.notes.map((n) => (
                  <li key={n.id} className={ui.itemBox}>
                    <p style={{ margin: 0 }}>{n.body}</p>
                    <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                      <span className={ui.muted}>{formatDateTime(n.createdAt)}</span>
                      <Button variant="secondary" onClick={() => delNoteMut.mutate(n.id)}>
                        Delete
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </SectionCard>

            <SectionCard title="Follow-up Reminders">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (remDate && remNote.trim()) remMut.mutate();
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}
              >
                <input
                  type="datetime-local"
                  className={ui.input}
                  required
                  value={remDate}
                  onChange={(e) => setRemDate(e.target.value)}
                />
                <input
                  className={ui.input}
                  required
                  placeholder="Reminder note (e.g. Send thank-you email)"
                  value={remNote}
                  onChange={(e) => setRemNote(e.target.value)}
                />
                <Button type="submit">Add Reminder</Button>
              </form>
              <ul className={ui.listStack}>
                {a.reminders.map((r) => (
                  <li key={r.id} className={ui.itemBox}>
                    <label className={ui.row}>
                      <input
                        type="checkbox"
                        checked={Boolean(r.completedAt)}
                        onChange={(e) => toggleRemMut.mutate({ id: r.id, done: e.target.checked })}
                      />
                      <span style={{ textDecoration: r.completedAt ? 'line-through' : 'none' }}>
                        <strong>{r.note}</strong> · {formatDateTime(r.remindAt)}
                      </span>
                    </label>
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
