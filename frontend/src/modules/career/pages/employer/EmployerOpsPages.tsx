import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { Message } from '../../../../design-system/Message';
import {
  addCandidateToPool,
  assignAssessment,
  createAssessment,
  createTalentPool,
  getEmployerAnalytics,
  getEmployerApplications,
  getEmployerAssessments,
  getEmployerInterviews,
  getTalentPools,
  removeCandidateFromPool,
  reviewAssessmentSubmission,
  scheduleInterview,
  submitInterviewFeedback,
  updateInterview,
} from '../../../../shared/api/career';
import { CareerShell } from '../../components/CareerShell';
import { formatDateTime, labelize } from '../../components/careerFormat';
import { careerStyles as ui, SectionCard, StatCard, StatusBadge } from '../../components/CareerUi';
import { useActiveEmployer } from './useActiveEmployer';

export function AssessmentsPage() {
  const qc = useQueryClient();
  const { active } = useActiveEmployer();
  const list = useQuery({
    queryKey: ['career', 'emp-assessments', active?.id],
    queryFn: () => getEmployerAssessments(active!.id),
    enabled: Boolean(active?.id),
  });
  const apps = useQuery({
    queryKey: ['career', 'emp-apps', active?.id],
    queryFn: () => getEmployerApplications(active!.id),
    enabled: Boolean(active?.id),
  });

  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [assignAppId, setAssignAppId] = useState('');
  const [deadline, setDeadline] = useState('');
  const [feedback, setFeedback] = useState('');
  const [outcome, setOutcome] = useState('MEETS_EXPECTATIONS');

  const createMut = useMutation({
    mutationFn: () => createAssessment(active!.id, { title, instructions }),
    onSuccess: () => {
      setTitle('');
      setInstructions('');
      void qc.invalidateQueries({ queryKey: ['career', 'emp-assessments', active?.id] });
    },
  });

  const assignMut = useMutation({
    mutationFn: (assessmentId: string) =>
      assignAssessment(active!.id, assessmentId, {
        applicationId: assignAppId,
        deadlineAt: new Date(deadline).toISOString(),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'emp-assessments', active?.id] }),
  });

  const reviewMut = useMutation({
    mutationFn: (submissionId: string) =>
      reviewAssessmentSubmission(active!.id, submissionId, {
        outcomeLabel: outcome,
        feedbackText: feedback || 'Reviewed by hiring team.',
      }),
    onSuccess: () => {
      setFeedback('');
      void qc.invalidateQueries({ queryKey: ['career', 'emp-assessments', active?.id] });
    },
  });

  return (
    <CareerShell
      workspace="employer"
      title="Assessment Workspace"
      subtitle="Create role-relevant assessments, assign to applicants, and review submissions."
    >
      <SectionCard title="Create Assessment">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate();
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}
        >
          <input
            className={ui.input}
            required
            placeholder="Assessment title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className={ui.textarea}
            required
            minLength={10}
            placeholder="Clear instructions and accessibility notes..."
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
          <Button type="submit">Create Assessment</Button>
        </form>
      </SectionCard>

      {(list.data?.items ?? []).map((a) => (
        <SectionCard key={a.id} title={a.title} subtitle={a.instructions}>
          <div className={ui.row}>
            <select
              className={ui.select}
              value={assignAppId}
              onChange={(e) => setAssignAppId(e.target.value)}
            >
              <option value="">Choose applicant…</option>
              {(apps.data?.items ?? []).map((app) => (
                <option key={app.id} value={app.id}>
                  {app.candidate.displayName} ({app.job.title})
                </option>
              ))}
            </select>
            <input
              type="datetime-local"
              className={ui.input}
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
            <Button
              variant="secondary"
              disabled={!assignAppId || !deadline}
              onClick={() => assignMut.mutate(a.id)}
            >
              Assign
            </Button>
          </div>
          <ul className={ui.listStack}>
            {a.assignments.map((as) => (
              <li key={as.assignmentId} className={ui.itemBox}>
                <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                  <strong>{as.candidateName}</strong>
                  <StatusBadge status={as.status} />
                </div>
                {as.submission && (
                  <>
                    <p className={ui.muted}>{as.submission.responseText}</p>
                    {as.submission.artifactUrl && (
                      <a href={as.submission.artifactUrl} target="_blank" rel="noopener noreferrer">
                        {as.submission.artifactUrl}
                      </a>
                    )}
                    {!as.review && (
                      <div className={ui.row}>
                        <select
                          className={ui.select}
                          value={outcome}
                          onChange={(e) => setOutcome(e.target.value)}
                        >
                          <option value="STRONG_FIT">Strong Fit</option>
                          <option value="MEETS_EXPECTATIONS">Meets Expectations</option>
                          <option value="NEEDS_DISCUSSION">Needs Discussion</option>
                          <option value="INSUFFICIENT">Insufficient</option>
                        </select>
                        <input
                          className={ui.input}
                          placeholder="Reviewer feedback..."
                          value={feedback}
                          onChange={(e) => setFeedback(e.target.value)}
                        />
                        <Button onClick={() => reviewMut.mutate(as.submission!.id)}>
                          Save Review
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        </SectionCard>
      ))}
    </CareerShell>
  );
}

export function InterviewsPage() {
  const qc = useQueryClient();
  const { active } = useActiveEmployer();
  const list = useQuery({
    queryKey: ['career', 'emp-interviews', active?.id],
    queryFn: () => getEmployerInterviews(active!.id),
    enabled: Boolean(active?.id),
  });
  const apps = useQuery({
    queryKey: ['career', 'emp-apps', active?.id],
    queryFn: () => getEmployerApplications(active!.id),
    enabled: Boolean(active?.id),
  });

  const [form, setForm] = useState({
    applicationId: '',
    title: 'Hiring Interview',
    interviewMode: 'VIDEO',
    startsAt: '',
    endsAt: '',
    timezone: 'America/Chicago',
    locationOrLink: '',
  });
  const [fbNotes, setFbNotes] = useState('');

  const schedMut = useMutation({
    mutationFn: () =>
      scheduleInterview(active!.id, {
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'emp-interviews', active?.id] }),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateInterview(active!.id, id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'emp-interviews', active?.id] }),
  });

  const fbMut = useMutation({
    mutationFn: (id: string) =>
      submitInterviewFeedback(active!.id, id, {
        recommendation: 'ADVANCE',
        notes: fbNotes || 'Solid session.',
      }),
    onSuccess: () => {
      setFbNotes('');
      void qc.invalidateQueries({ queryKey: ['career', 'emp-interviews', active?.id] });
    },
  });

  return (
    <CareerShell
      workspace="employer"
      title="Interview Management"
      subtitle="Timezone-aware scheduling with conflict checks and confidential team feedback."
    >
      <SectionCard title="Schedule Interview">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            schedMut.mutate();
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
        >
          <div className={ui.formGrid}>
            <select
              className={ui.select}
              required
              value={form.applicationId}
              onChange={(e) => setForm((f) => ({ ...f, applicationId: e.target.value }))}
            >
              <option value="">Choose applicant…</option>
              {(apps.data?.items ?? []).map((app) => (
                <option key={app.id} value={app.id}>
                  {app.candidate.displayName} ({app.job.title})
                </option>
              ))}
            </select>
            <input
              className={ui.input}
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Interview title"
            />
            <select
              className={ui.select}
              value={form.interviewMode}
              onChange={(e) => setForm((f) => ({ ...f, interviewMode: e.target.value }))}
            >
              <option value="VIDEO">Video</option>
              <option value="PHONE">Phone</option>
              <option value="IN_PERSON">In person</option>
              <option value="PANEL">Panel</option>
            </select>
            <input
              type="datetime-local"
              className={ui.input}
              required
              value={form.startsAt}
              onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
            />
            <input
              type="datetime-local"
              className={ui.input}
              required
              value={form.endsAt}
              onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
            />
            <select
              className={ui.select}
              value={form.timezone}
              onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
            >
              <option value="America/New_York">Eastern (ET)</option>
              <option value="America/Chicago">Central (CT)</option>
              <option value="America/Denver">Mountain (MT)</option>
              <option value="America/Los_Angeles">Pacific (PT)</option>
              <option value="UTC">UTC</option>
            </select>
          </div>
          {schedMut.isError && (
            <Message tone="error" title="Could not schedule">
              <p>{schedMut.error.message}</p>
            </Message>
          )}
          <Button type="submit">Schedule Interview</Button>
        </form>
      </SectionCard>

      <SectionCard title="Scheduled History">
        <ul className={ui.listStack}>
          {(list.data?.items ?? []).map((iv) => (
            <li key={iv.id} className={ui.itemBox}>
              <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                <strong>
                  {iv.title} — {iv.candidateName}
                </strong>
                <StatusBadge status={iv.status} />
              </div>
              <p className={ui.muted}>
                {iv.jobTitle} · {labelize(iv.mode)} · {formatDateTime(iv.startsAt, iv.timezone)}
              </p>
              <div className={ui.row}>
                {iv.status === 'SCHEDULED' && (
                  <>
                    <Button
                      variant="secondary"
                      onClick={() => statusMut.mutate({ id: iv.id, status: 'COMPLETED' })}
                    >
                      Mark Completed
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => statusMut.mutate({ id: iv.id, status: 'CANCELLED' })}
                    >
                      Cancel
                    </Button>
                  </>
                )}
                <input
                  className={ui.input}
                  placeholder="Internal feedback note..."
                  value={fbNotes}
                  onChange={(e) => setFbNotes(e.target.value)}
                />
                <Button variant="secondary" onClick={() => fbMut.mutate(iv.id)}>
                  Save Feedback
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </SectionCard>
    </CareerShell>
  );
}

export function TalentPoolPage() {
  const qc = useQueryClient();
  const { active } = useActiveEmployer();
  const pools = useQuery({
    queryKey: ['career', 'pools', active?.id],
    queryFn: () => getTalentPools(active!.id),
    enabled: Boolean(active?.id),
  });
  const apps = useQuery({
    queryKey: ['career', 'emp-apps', active?.id],
    queryFn: () => getEmployerApplications(active!.id),
    enabled: Boolean(active?.id),
  });
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [pickCand, setPickCand] = useState('');

  const createMut = useMutation({
    mutationFn: () => createTalentPool(active!.id, { name, description: desc }),
    onSuccess: () => {
      setName('');
      setDesc('');
      void qc.invalidateQueries({ queryKey: ['career', 'pools', active?.id] });
    },
  });

  const addMut = useMutation({
    mutationFn: (poolId: string) =>
      addCandidateToPool(active!.id, poolId, { candidateId: pickCand }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'pools', active?.id] }),
  });

  const rmMut = useMutation({
    mutationFn: ({ poolId, candidateId }: { poolId: string; candidateId: string }) =>
      removeCandidateFromPool(active!.id, poolId, candidateId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'pools', active?.id] }),
  });

  return (
    <CareerShell
      workspace="employer"
      title="Talent Pool"
      subtitle="Save, organize and track permitted candidates across future roles."
    >
      <SectionCard title="Create Talent Pool">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate();
          }}
          className={ui.row}
        >
          <input
            className={ui.input}
            required
            placeholder="Pool name (e.g. Frontend Bench)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className={ui.input}
            placeholder="Description"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
          <Button type="submit">Create Pool</Button>
        </form>
      </SectionCard>

      {(pools.data?.items ?? []).map((pool) => (
        <SectionCard key={pool.id} title={pool.name} subtitle={pool.description || ''}>
          <div className={ui.row}>
            <select
              className={ui.select}
              value={pickCand}
              onChange={(e) => setPickCand(e.target.value)}
            >
              <option value="">Add applicant to pool…</option>
              {(apps.data?.items ?? []).map((a) => (
                <option key={a.candidate.id} value={a.candidate.id}>
                  {a.candidate.displayName}
                </option>
              ))}
            </select>
            <Button variant="secondary" disabled={!pickCand} onClick={() => addMut.mutate(pool.id)}>
              Add Candidate
            </Button>
          </div>
          <ul className={ui.listStack}>
            {pool.candidates.map((c) => (
              <li key={c.id} className={ui.row} style={{ justifyContent: 'space-between' }}>
                <span>
                  <strong>{c.displayName}</strong> {c.headline ? `— ${c.headline}` : ''}
                </span>
                <Button
                  variant="secondary"
                  onClick={() => rmMut.mutate({ poolId: pool.id, candidateId: c.candidateId })}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </SectionCard>
      ))}
    </CareerShell>
  );
}

export function HiringAnalyticsPage() {
  const { active } = useActiveEmployer();
  const stats = useQuery({
    queryKey: ['career', 'emp-analytics', active?.id],
    queryFn: () => getEmployerAnalytics(active!.id),
    enabled: Boolean(active?.id),
  });
  const d = stats.data;
  const maxStage = d
    ? Math.max(1, ...Object.values(d.applicationsByStage as Record<string, number>))
    : 1;

  return (
    <CareerShell
      workspace="employer"
      title="Hiring Analytics"
      subtitle="Real database-aggregated metrics scoped strictly to your organization."
    >
      {d && (
        <>
          <div className={ui.statGrid}>
            <StatCard
              label="Total Jobs"
              value={d.totals.jobs}
              hint={`${d.totals.activeJobs} active`}
            />
            <StatCard label="Total Applications" value={d.totals.applications} />
            <StatCard label="Interviews" value={d.totals.interviews} />
            <StatCard label="Selected" value={d.totals.selected} />
          </div>

          <SectionCard
            title="Applications by Stage"
            subtitle="Visual distribution with exact accessible counts"
          >
            {Object.keys(d.applicationsByStage).length === 0 ? (
              <p className={ui.muted}>No application data yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                {Object.entries(d.applicationsByStage).map(([stage, count]) => (
                  <div key={stage} className={ui.barRow}>
                    <strong>{labelize(stage)}</strong>
                    <div className={ui.meter}>
                      <div
                        className={ui.meterFill}
                        style={{ width: `${(count / maxStage) * 100}%` }}
                      />
                    </div>
                    <span>{count}</span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Job-Level Performance">
            <div className={ui.tableWrap}>
              <table className={ui.table}>
                <thead>
                  <tr>
                    <th>Job Title</th>
                    <th>Status</th>
                    <th>Applications</th>
                  </tr>
                </thead>
                <tbody>
                  {d.jobBreakdown.map((r) => (
                    <tr key={r.jobId}>
                      <td>
                        <strong>{r.title}</strong>
                      </td>
                      <td>
                        <StatusBadge status={r.status} />
                      </td>
                      <td>{r.applications}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </>
      )}
    </CareerShell>
  );
}
