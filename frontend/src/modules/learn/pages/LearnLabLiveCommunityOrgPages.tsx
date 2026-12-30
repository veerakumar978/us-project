import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import {
  addDiscussionReply,
  assignOrgCourse,
  createDiscussion,
  createOrgBatch,
  createOrgDepartment,
  createOrganisation,
  getAdminCertificates,
  getAdminCommunityReports,
  getAdminMentors,
  getCommunities,
  getCommunityDiscussions,
  getGradingQueue,
  getLabExercises,
  getLiveSessions,
  getOrgDashboard,
  getPendingProjectSubmissions,
  gradeManualAttempt,
  type LabExerciseRow,
  moderateCommunityReport,
  registerLiveSession,
  reviewProjectSubmission,
  revokeAdminCertificate,
  submitLabCode,
  toggleDiscussionLike,
  verifyAdminMentor,
} from '../../../shared/api/learnEcosystem';
import { searchLearnCourses } from '../../../shared/api/learn';
import { Button } from '../../../design-system/Button';
import { LearnShell, learnStyles as s, useLearnLanguage } from '../components/LearnShell';

export function LearnLabPage() {
  const { lang, setLang } = useLearnLanguage();
  const q = useQuery({ queryKey: ['learn', 'lab'], queryFn: getLabExercises });
  const [selected, setSelected] = useState<LabExerciseRow | null>(null);
  const [code, setCode] = useState('');
  const [previewDoc, setPreviewDoc] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const openEx = (ex: LabExerciseRow) => {
    setSelected(ex);
    setCode(ex.starterCode);
    setPreviewDoc('');
    setNotice(null);
  };

  const save = useMutation({
    mutationFn: (markCompleted: boolean) => submitLabCode(selected!.id, { code, markCompleted }),
    onSuccess: (res) => setNotice(res.sandboxMessage),
  });

  return (
    <LearnShell
      workspace="learner"
      title="U LEARN Lab"
      subtitle="HTML/CSS/JS runs inside an isolated sandboxed iframe. Python/SQL require an external container sandbox."
      lang={lang}
      onLangChange={setLang}
    >
      {q.data && <div className={s.box}>{q.data.sandboxStatus.note}</div>}
      <div className={s.grid}>
        {q.data?.items.map((ex) => (
          <article key={ex.id} className={s.card}>
            <div className={s.row}>
              <span className={s.badge}>{ex.language}</span>
              <span className={s.badge}>{ex.difficulty}</span>
              <span
                className={`${s.badge} ${ex.executionMode === 'BROWSER_SANDBOX' ? s.badgeOk : s.badgeWarn}`}
              >
                {ex.executionMode === 'BROWSER_SANDBOX' ? 'Browser Sandbox' : 'Container Required'}
              </span>
            </div>
            <h3>{ex.title}</h3>
            <p className={s.muted}>{ex.instructions}</p>
            <Button variant="secondary" onClick={() => openEx(ex)}>
              Open Exercise
            </Button>
          </article>
        ))}
      </div>

      {selected && (
        <section className={s.card}>
          <h2>{selected.title}</h2>
          <p className={s.muted}>{selected.instructions}</p>
          {notice && <div className={s.box}>{notice}</div>}
          <textarea
            className={s.textarea}
            style={{ fontFamily: 'monospace', minHeight: '11rem' }}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <div className={s.row}>
            {selected.executionMode === 'BROWSER_SANDBOX' && (
              <Button onClick={() => setPreviewDoc(code)}>Run in Sandboxed Preview</Button>
            )}
            <Button
              variant="secondary"
              onClick={() => save.mutate(false)}
              disabled={save.isPending}
            >
              Save Submission
            </Button>
            {selected.executionMode === 'BROWSER_SANDBOX' && (
              <Button
                variant="secondary"
                onClick={() => save.mutate(true)}
                disabled={save.isPending}
              >
                Save & Complete
              </Button>
            )}
          </div>
          {previewDoc && selected.executionMode === 'BROWSER_SANDBOX' && (
            <iframe
              title="Isolated Lab Sandbox Preview"
              sandbox="allow-scripts"
              srcDoc={previewDoc}
              style={{
                width: '100%',
                height: '240px',
                border: '1px solid #cbd5e1',
                borderRadius: 12,
                background: '#fff',
              }}
            />
          )}
        </section>
      )}
    </LearnShell>
  );
}

export function LearnLivePage() {
  const { lang, setLang } = useLearnLanguage();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['learn', 'live'], queryFn: getLiveSessions });
  const reg = useMutation({
    mutationFn: registerLiveSession,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'live'] }),
  });

  return (
    <LearnShell
      workspace="learner"
      title="Live Learning"
      subtitle="Live classes, webinars, workshops and doubt-clearing sessions."
      lang={lang}
      onLangChange={setLang}
    >
      <div className={s.grid}>
        {q.data?.items.map((ses) => (
          <article key={ses.id} className={s.card}>
            <div className={s.row}>
              <span className={s.badge}>{ses.sessionType}</span>
              <span className={s.badge}>{ses.languageCode.toUpperCase()}</span>
              <span className={s.badge}>
                {ses.registeredCount}/{ses.capacity}
              </span>
            </div>
            <h3>{ses.title}</h3>
            <p className={s.muted}>{ses.description}</p>
            <p className={s.muted}>
              Host: {ses.hostName} · {new Date(ses.startsAt).toLocaleString()}
            </p>
            {ses.isRegistered ? (
              <div className={s.row}>
                <span className={`${s.badge} ${s.badgeOk}`}>Registered</span>
                {ses.meetingUrl && (
                  <a
                    href={ses.meetingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={s.switchLink}
                  >
                    Open Session Link
                  </a>
                )}
              </div>
            ) : (
              <Button onClick={() => reg.mutate(ses.id)} disabled={reg.isPending}>
                Register
              </Button>
            )}
          </article>
        ))}
      </div>
    </LearnShell>
  );
}

export function LearnCommunityPage() {
  const { lang, setLang } = useLearnLanguage();
  const qc = useQueryClient();
  const comms = useQuery({ queryKey: ['learn', 'communities'], queryFn: getCommunities });
  const [activeId, setActiveId] = useState<string>('');
  const selectedId = activeId || comms.data?.items[0]?.id || '';

  const discs = useQuery({
    queryKey: ['learn', 'discussions', selectedId],
    queryFn: () => getCommunityDiscussions(selectedId),
    enabled: Boolean(selectedId),
  });

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const postDisc = useMutation({
    mutationFn: () => createDiscussion(selectedId, { postType: 'DISCUSSION', title, body }),
    onSuccess: () => {
      setTitle('');
      setBody('');
      void qc.invalidateQueries({ queryKey: ['learn', 'discussions', selectedId] });
    },
  });

  const reply = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) => addDiscussionReply(id, text),
    onSuccess: (_d, vars) => {
      setReplyText((p) => ({ ...p, [vars.id]: '' }));
      void qc.invalidateQueries({ queryKey: ['learn', 'discussions', selectedId] });
    },
  });

  const like = useMutation({
    mutationFn: toggleDiscussionLike,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'discussions', selectedId] }),
  });

  return (
    <LearnShell
      workspace="learner"
      title="Learning Community"
      subtitle="Subject discussions, questions, resource sharing and moderated Q&A."
      lang={lang}
      onLangChange={setLang}
    >
      <div className={s.row}>
        {comms.data?.items.map((c) => (
          <Button
            key={c.id}
            variant={c.id === selectedId ? 'primary' : 'secondary'}
            onClick={() => setActiveId(c.id)}
          >
            {c.name} ({c.discussionCount})
          </Button>
        ))}
      </div>

      {selectedId && (
        <section className={s.card}>
          <h2>Start a Discussion</h2>
          <form
            className={s.formGrid}
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              postDisc.mutate();
            }}
          >
            <label className={s.field}>
              Title
              <input
                className={s.input}
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className={s.field} style={{ gridColumn: '1 / -1' }}>
              Message
              <textarea
                className={s.textarea}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </label>
            <div>
              <Button type="submit" disabled={postDisc.isPending}>
                Post
              </Button>
            </div>
          </form>
        </section>
      )}

      <ul className={s.stack}>
        {discs.data?.items.map((d) => (
          <li key={d.id} className={s.card}>
            <div className={s.row}>
              <span className={s.badge}>{d.postType}</span>
              {d.isPinned && <span className={`${s.badge} ${s.badgeOk}`}>Pinned</span>}
              <strong>{d.authorName}</strong>
            </div>
            <h3>{d.title}</h3>
            <p>{d.body}</p>
            <div className={s.row}>
              <Button variant="secondary" onClick={() => like.mutate(d.id)}>
                {d.likedByMe ? 'Liked' : 'Like'} ({d.likeCount})
              </Button>
            </div>
            {d.replies.map((r) => (
              <div key={r.id} className={s.box}>
                <strong>
                  {r.authorName} {r.isInstructorAnswer ? '· Instructor' : ''}
                </strong>
                <p className={s.muted}>{r.body}</p>
              </div>
            ))}
            <div className={s.row}>
              <input
                className={s.input}
                placeholder="Write a reply…"
                value={replyText[d.id] ?? ''}
                onChange={(e) => setReplyText((p) => ({ ...p, [d.id]: e.target.value }))}
              />
              <Button
                variant="secondary"
                onClick={() => {
                  const text = replyText[d.id]?.trim();
                  if (text) reply.mutate({ id: d.id, text });
                }}
              >
                Reply
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </LearnShell>
  );
}

export function OrganisationWorkspacePage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['learn', 'org'], queryFn: getOrgDashboard });
  const courses = useQuery({
    queryKey: ['learn', 'courses-all'],
    queryFn: () => searchLearnCourses({}),
  });
  const [orgName, setOrgName] = useState('');
  const [deptName, setDeptName] = useState('');
  const [batchName, setBatchName] = useState('');
  const [assignBatchId, setAssignBatchId] = useState('');
  const [assignCourseId, setAssignCourseId] = useState('');

  const createOrgMut = useMutation({
    mutationFn: () => createOrganisation({ name: orgName, orgType: 'TRAINING_INSTITUTE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'org'] }),
  });
  const addDept = useMutation({
    mutationFn: () => createOrgDepartment({ name: deptName }),
    onSuccess: () => {
      setDeptName('');
      void qc.invalidateQueries({ queryKey: ['learn', 'org'] });
    },
  });
  const addBatch = useMutation({
    mutationFn: () => createOrgBatch({ name: batchName }),
    onSuccess: () => {
      setBatchName('');
      void qc.invalidateQueries({ queryKey: ['learn', 'org'] });
    },
  });
  const assign = useMutation({
    mutationFn: () => assignOrgCourse({ batchId: assignBatchId, courseId: assignCourseId }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'org'] }),
  });

  return (
    <LearnShell
      workspace="org"
      title={q.data?.organisation?.name ?? 'Organisation Workspace'}
      subtitle="Manage departments, batches and course assignments."
    >
      {!q.data?.organisation ? (
        <section className={s.card}>
          <h2>Create Organisation Profile</h2>
          <div className={s.row}>
            <input
              className={s.input}
              placeholder="Organisation name"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
            />
            <Button onClick={() => createOrgMut.mutate()} disabled={!orgName.trim()}>
              Create
            </Button>
          </div>
        </section>
      ) : (
        <>
          <div className={s.stats}>
            <div className={s.stat}>
              <span className={s.statLabel}>Departments</span>
              <span className={s.statValue}>{q.data.departments.length}</span>
            </div>
            <div className={s.stat}>
              <span className={s.statLabel}>Batches</span>
              <span className={s.statValue}>{q.data.batches.length}</span>
            </div>
            <div className={s.stat}>
              <span className={s.statLabel}>Assignments</span>
              <span className={s.statValue}>{q.data.assignments.length}</span>
            </div>
            <div className={s.stat}>
              <span className={s.statLabel}>Members</span>
              <span className={s.statValue}>{q.data.members.length}</span>
            </div>
          </div>

          <section className={s.card}>
            <h2>Departments & Batches</h2>
            <div className={s.row}>
              <input
                className={s.input}
                placeholder="New department"
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
              />
              <Button
                variant="secondary"
                onClick={() => addDept.mutate()}
                disabled={!deptName.trim()}
              >
                Add Dept
              </Button>
              <input
                className={s.input}
                placeholder="New batch"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
              />
              <Button
                variant="secondary"
                onClick={() => addBatch.mutate()}
                disabled={!batchName.trim()}
              >
                Add Batch
              </Button>
            </div>
            <div className={s.row}>
              <select
                className={s.select}
                value={assignBatchId}
                onChange={(e) => setAssignBatchId(e.target.value)}
              >
                <option value="">Select batch…</option>
                {q.data.batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <select
                className={s.select}
                value={assignCourseId}
                onChange={(e) => setAssignCourseId(e.target.value)}
              >
                <option value="">Select course…</option>
                {courses.data?.items.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <Button onClick={() => assign.mutate()} disabled={!assignBatchId || !assignCourseId}>
                Assign Course
              </Button>
            </div>
            <ul className={s.stack}>
              {q.data.assignments.map((a) => (
                <li key={a.id} className={s.box}>
                  <strong>{a.batchName}</strong> → {a.courseTitle}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </LearnShell>
  );
}

export function InstructorReviewsPage() {
  const qc = useQueryClient();
  const subs = useQuery({
    queryKey: ['learn', 'proj-subs'],
    queryFn: getPendingProjectSubmissions,
  });
  const queue = useQuery({ queryKey: ['learn', 'grading-queue'], queryFn: getGradingQueue });
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [marks, setMarks] = useState<Record<string, number>>({});

  const revSub = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'APPROVED' | 'CHANGES_REQUESTED' }) =>
      reviewProjectSubmission(id, {
        decision,
        feedback: feedback[id] || 'Reviewed by instructor.',
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'proj-subs'] }),
  });

  const grade = useMutation({
    mutationFn: ({ attemptId, answerId }: { attemptId: string; answerId: string }) =>
      gradeManualAttempt(attemptId, [
        { answerId, marksAwarded: marks[answerId] ?? 0, feedback: 'Manually reviewed.' },
      ]),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'grading-queue'] }),
  });

  return (
    <LearnShell
      workspace="instructor"
      title="Human Review Queue"
      subtitle="Manually grade subjective answers and approve project submissions (Zero AI)."
    >
      <section className={s.card}>
        <h2>Pending Project Submissions</h2>
        {subs.data?.items.length === 0 && (
          <p className={s.muted}>No pending project submissions.</p>
        )}
        <ul className={s.stack}>
          {subs.data?.items.map((sub) => (
            <li key={sub.id} className={s.box}>
              <strong>
                {sub.projectTitle} — {sub.learnerName} ({sub.submissionType})
              </strong>
              <p>{sub.summary}</p>
              <input
                className={s.input}
                placeholder="Reviewer feedback…"
                value={feedback[sub.id] ?? ''}
                onChange={(e) => setFeedback((p) => ({ ...p, [sub.id]: e.target.value }))}
              />
              <div className={s.row}>
                <Button onClick={() => revSub.mutate({ id: sub.id, decision: 'APPROVED' })}>
                  Approve
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => revSub.mutate({ id: sub.id, decision: 'CHANGES_REQUESTED' })}
                >
                  Request Changes
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className={s.card}>
        <h2>Subjective Assessment Grading</h2>
        {queue.data?.items.length === 0 && (
          <p className={s.muted}>No assessments awaiting manual grading.</p>
        )}
        <ul className={s.stack}>
          {queue.data?.items.map((item) => (
            <li key={item.attemptId} className={s.box}>
              <strong>
                {item.assessmentTitle} — {item.learnerName}
              </strong>
              {item.subjectiveAnswers.map((sa) => (
                <div key={sa.answerId} className={s.box}>
                  <strong>
                    {sa.prompt} (max {sa.maxMarks})
                  </strong>
                  <p className={s.muted}>{sa.textAnswer ?? '(no response)'}</p>
                  <div className={s.row}>
                    <input
                      type="number"
                      min={0}
                      max={sa.maxMarks}
                      className={s.input}
                      style={{ width: 90 }}
                      value={marks[sa.answerId] ?? 0}
                      onChange={(e) =>
                        setMarks((p) => ({ ...p, [sa.answerId]: Number(e.target.value) }))
                      }
                    />
                    <Button
                      onClick={() =>
                        grade.mutate({ attemptId: item.attemptId, answerId: sa.answerId })
                      }
                    >
                      Save Grade
                    </Button>
                  </div>
                </div>
              ))}
            </li>
          ))}
        </ul>
      </section>
    </LearnShell>
  );
}

export function LearnAdminEcosystemPage() {
  const qc = useQueryClient();
  const mentors = useQuery({ queryKey: ['learn', 'admin-mentors'], queryFn: getAdminMentors });
  const certs = useQuery({ queryKey: ['learn', 'admin-certs'], queryFn: getAdminCertificates });
  const reports = useQuery({
    queryKey: ['learn', 'admin-reports'],
    queryFn: getAdminCommunityReports,
  });

  const verifyM = useMutation({
    mutationFn: (userId: string) => verifyAdminMentor(userId, 'VERIFIED', 'Verified by admin.'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'admin-mentors'] }),
  });
  const revokeC = useMutation({
    mutationFn: (certId: string) => revokeAdminCertificate(certId, 'Administrative revocation.'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'admin-certs'] }),
  });
  const modR = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'HIDDEN' | 'DISMISSED' }) =>
      moderateCommunityReport(id, action, 'Reviewed by moderator.'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'admin-reports'] }),
  });

  return (
    <LearnShell
      workspace="admin"
      title="Mentors, Certificates & Moderation"
      subtitle="Governance controls across U LEARN Phases 2 & 3."
    >
      <section className={s.card}>
        <h2>Mentors</h2>
        <ul className={s.stack}>
          {mentors.data?.items.map((m) => (
            <li key={m.userId} className={s.box}>
              <div className={s.row}>
                <strong>{m.fullName}</strong>
                <span className={s.badge}>{m.verificationStatus}</span>
                {m.verificationStatus !== 'VERIFIED' && (
                  <Button onClick={() => verifyM.mutate(m.userId)}>Verify</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className={s.card}>
        <h2>Certificates</h2>
        <ul className={s.stack}>
          {certs.data?.items.map((c) => (
            <li key={c.id} className={s.box}>
              <div className={s.row}>
                <strong>{c.certificateCode}</strong> — {c.title} ({c.learnerName})
                <span className={s.badge}>{c.status}</span>
                {c.status === 'ACTIVE' && (
                  <Button variant="secondary" onClick={() => revokeC.mutate(c.id)}>
                    Revoke
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className={s.card}>
        <h2>Community Reports</h2>
        {reports.data?.items.length === 0 && <p className={s.muted}>No open reports.</p>}
        <ul className={s.stack}>
          {reports.data?.items.map((r) => (
            <li key={r.id} className={s.box}>
              <div className={s.row}>
                <span className={s.badge}>{r.targetType}</span>
                <span className={s.badge}>{r.status}</span>
                <span>{r.reason}</span>
              </div>
              {r.status === 'OPEN' && (
                <div className={s.row}>
                  <Button onClick={() => modR.mutate({ id: r.id, action: 'HIDDEN' })}>
                    Hide Content
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => modR.mutate({ id: r.id, action: 'DISMISSED' })}
                  >
                    Dismiss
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
