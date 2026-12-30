import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  completePathStage,
  enrolLearningPath,
  enrolLearnProject,
  getLearningPathDetail,
  getLearningPaths,
  getLearnProjectDetail,
  getLearnProjects,
  setProjectShowcase,
  submitLearnProject,
  toggleProjectTask,
} from '../../../shared/api/learnEcosystem';
import { Button } from '../../../design-system/Button';
import { LearnShell, learnStyles as s, useLearnLanguage } from '../components/LearnShell';

export function LearnPathsPage() {
  const { lang, setLang } = useLearnLanguage();
  const paths = useQuery({ queryKey: ['learn', 'paths'], queryFn: getLearningPaths });

  return (
    <LearnShell
      workspace="learner"
      title="Learning Paths"
      subtitle="Structured rule-based roadmaps with explicit stage dependencies."
      lang={lang}
      onLangChange={setLang}
    >
      {paths.isPending && <p className={s.muted}>Loading learning paths…</p>}
      {paths.isError && <p className={s.muted}>Could not load learning paths.</p>}
      <div className={s.grid}>
        {paths.data?.items.map((p) => (
          <article key={p.id} className={s.card}>
            <div className={s.row}>
              <span className={s.badge}>{p.difficulty}</span>
              <span className={s.badge}>{p.estimatedHours}h</span>
              {p.isDemo && <span className={`${s.badge} ${s.badgeDemo}`}>Demo</span>}
            </div>
            <h3>{p.title}</h3>
            <p className={s.muted}>{p.description}</p>
            <div className={s.meter}>
              <div className={s.meterFill} style={{ width: `${p.progressPercent}%` }} />
            </div>
            <p className={s.muted}>
              {p.completedStages} / {p.totalStages} stages completed ({p.progressPercent}%)
            </p>
            <Link to={`/learn/paths/${p.id}`} className={s.switchLink}>
              Open Path
            </Link>
          </article>
        ))}
      </div>
    </LearnShell>
  );
}

export function LearnPathDetailPage() {
  const { pathId = '' } = useParams();
  const { lang, setLang } = useLearnLanguage();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ['learn', 'path', pathId],
    queryFn: () => getLearningPathDetail(pathId),
    enabled: Boolean(pathId),
  });

  const enrol = useMutation({
    mutationFn: () => enrolLearningPath(pathId),
    onSuccess: () => {
      setMsg('Enrolled in learning path.');
      void qc.invalidateQueries({ queryKey: ['learn', 'path', pathId] });
    },
  });

  const markStage = useMutation({
    mutationFn: (stageId: string) => completePathStage(pathId, stageId),
    onSuccess: (res) => {
      setMsg(
        res.status === 'COMPLETED'
          ? 'Path completed! Certificate & badge issued.'
          : `Progress updated: ${res.progressPercent}%.`,
      );
      void qc.invalidateQueries({ queryKey: ['learn', 'path', pathId] });
    },
    onError: (e: Error) => setMsg(e.message),
  });

  const data = q.data;
  return (
    <LearnShell
      workspace="learner"
      title={data?.title ?? 'Learning Path'}
      subtitle={data?.completionCriteria}
      lang={lang}
      onLangChange={setLang}
      action={
        <Link to="/learn/paths" className={s.switchLink}>
          ← All Paths
        </Link>
      }
    >
      {msg && <div className={s.box}>{msg}</div>}
      {data && (
        <section className={s.card}>
          <p>{data.description}</p>
          {!data.enrolment && (
            <div>
              <Button onClick={() => enrol.mutate()} disabled={enrol.isPending}>
                Start Learning Path
              </Button>
            </div>
          )}
          <ul className={s.stack}>
            {data.stages.map((st) => (
              <li key={st.id} className={s.box}>
                <div className={s.row}>
                  <span className={s.badge}>Stage {st.stageOrder}</span>
                  <span className={s.badge}>{st.stageType}</span>
                  {st.completed && <span className={`${s.badge} ${s.badgeOk}`}>Completed</span>}
                  {!st.unlocked && <span className={`${s.badge} ${s.badgeWarn}`}>Locked</span>}
                </div>
                <strong>{st.title}</strong>
                {st.description && <p className={s.muted}>{st.description}</p>}
                <div className={s.row}>
                  {st.courseId && (
                    <Link to={`/learn/courses/${st.courseId}`} className={s.switchLink}>
                      Open Linked Course
                    </Link>
                  )}
                  {data.enrolment && !st.completed && st.unlocked && (
                    <Button
                      variant="secondary"
                      onClick={() => markStage.mutate(st.id)}
                      disabled={markStage.isPending}
                    >
                      Mark Stage Complete
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </LearnShell>
  );
}

export function LearnProjectsPage() {
  const { lang, setLang } = useLearnLanguage();
  const q = useQuery({ queryKey: ['learn', 'projects'], queryFn: getLearnProjects });

  return (
    <LearnShell
      workspace="learner"
      title="Project Studio"
      subtitle="Build practical projects with milestones, human review and portfolio showcase."
      lang={lang}
      onLangChange={setLang}
    >
      <div className={s.grid}>
        {q.data?.items.map((p) => (
          <article key={p.id} className={s.card}>
            <div className={s.row}>
              <span className={s.badge}>{p.difficulty}</span>
              <span className={s.badge}>{p.estimatedHours}h</span>
              {p.myStatus && <span className={`${s.badge} ${s.badgeOk}`}>{p.myStatus}</span>}
            </div>
            <h3>{p.title}</h3>
            <p className={s.muted}>{p.problemStatement}</p>
            <Link to={`/learn/projects/${p.id}`} className={s.switchLink}>
              Open Project Studio
            </Link>
          </article>
        ))}
      </div>
    </LearnShell>
  );
}

export function LearnProjectDetailPage() {
  const { projectId = '' } = useParams();
  const { lang, setLang } = useLearnLanguage();
  const qc = useQueryClient();
  const [summary, setSummary] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [subType, setSubType] = useState<'MILESTONE' | 'FINAL'>('FINAL');
  const [notice, setNotice] = useState<string | null>(null);

  const q = useQuery({
    queryKey: ['learn', 'project', projectId],
    queryFn: () => getLearnProjectDetail(projectId),
    enabled: Boolean(projectId),
  });

  const enrol = useMutation({
    mutationFn: () => enrolLearnProject(projectId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'project', projectId] }),
  });

  const toggle = useMutation({
    mutationFn: ({ taskId, done }: { taskId: string; done: boolean }) =>
      toggleProjectTask(projectId, taskId, done),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'project', projectId] }),
  });

  const submit = useMutation({
    mutationFn: () =>
      submitLearnProject(projectId, {
        submissionType: subType,
        summary,
        repoUrl: repoUrl || undefined,
        liveUrl: liveUrl || undefined,
      }),
    onSuccess: () => {
      setNotice('Submission sent for human instructor/mentor review.');
      setSummary('');
      void qc.invalidateQueries({ queryKey: ['learn', 'project', projectId] });
    },
    onError: (e: Error) => setNotice(e.message),
  });

  const showcase = useMutation({
    mutationFn: (isPublic: boolean) => setProjectShowcase(projectId, isPublic),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['learn', 'project', projectId] }),
  });

  const data = q.data;
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit.mutate();
  };

  return (
    <LearnShell
      workspace="learner"
      title={data?.title ?? 'Project'}
      subtitle={data?.problemStatement}
      lang={lang}
      onLangChange={setLang}
      action={
        <Link to="/learn/projects" className={s.switchLink}>
          ← All Projects
        </Link>
      }
    >
      {notice && <div className={s.box}>{notice}</div>}
      {data && (
        <>
          <section className={s.card}>
            <p>{data.description}</p>
            {!data.enrolment ? (
              <div>
                <Button onClick={() => enrol.mutate()} disabled={enrol.isPending}>
                  Enrol in Project
                </Button>
              </div>
            ) : (
              <div className={s.row}>
                <span className={`${s.badge} ${s.badgeOk}`}>Status: {data.enrolment.status}</span>
                <label className={s.row}>
                  <input
                    type="checkbox"
                    checked={data.enrolment.isPublicShowcase}
                    onChange={(e) => showcase.mutate(e.target.checked)}
                  />
                  <span>Show in public showcase (when approved)</span>
                </label>
              </div>
            )}
          </section>

          <section className={s.card}>
            <h2>Tasks Checklist</h2>
            <ul className={s.stack}>
              {data.tasks.map((t) => {
                const done = data.enrolment?.completedTaskIds.includes(t.id) ?? false;
                return (
                  <li key={t.id} className={s.box}>
                    <label className={s.row}>
                      <input
                        type="checkbox"
                        disabled={!data.enrolment}
                        checked={done}
                        onChange={(e) => toggle.mutate({ taskId: t.id, done: e.target.checked })}
                      />
                      <strong>{t.title}</strong>
                    </label>
                    {t.description && <p className={s.muted}>{t.description}</p>}
                  </li>
                );
              })}
            </ul>
          </section>

          {data.enrolment && (
            <section className={s.card}>
              <h2>Submit for Human Review</h2>
              <form className={s.formGrid} onSubmit={handleSubmit}>
                <label className={s.field}>
                  Submission Type
                  <select
                    className={s.select}
                    value={subType}
                    onChange={(e) => setSubType(e.target.value as 'MILESTONE' | 'FINAL')}
                  >
                    <option value="MILESTONE">Milestone</option>
                    <option value="FINAL">Final Submission</option>
                  </select>
                </label>
                <label className={s.field}>
                  Repository URL (HTTPS)
                  <input
                    className={s.input}
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                  />
                </label>
                <label className={s.field}>
                  Live Demo URL (HTTPS)
                  <input
                    className={s.input}
                    value={liveUrl}
                    onChange={(e) => setLiveUrl(e.target.value)}
                  />
                </label>
                <label className={s.field} style={{ gridColumn: '1 / -1' }}>
                  Summary & Reflection
                  <textarea
                    className={s.textarea}
                    required
                    minLength={10}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                  />
                </label>
                <div>
                  <Button type="submit" disabled={submit.isPending}>
                    Submit Project
                  </Button>
                </div>
              </form>
            </section>
          )}

          {data.submissions.length > 0 && (
            <section className={s.card}>
              <h2>Submission History & Reviews</h2>
              <ul className={s.stack}>
                {data.submissions.map((sub) => (
                  <li key={sub.id} className={s.box}>
                    <div className={s.row}>
                      <span className={s.badge}>{sub.submissionType}</span>
                      <span className={s.badge}>{sub.status}</span>
                    </div>
                    <p>{sub.summary}</p>
                    {sub.reviews.map((r) => (
                      <div key={r.id} className={s.box}>
                        <strong>
                          {r.reviewerName} ({r.reviewerRole}) — {r.decision}
                          {r.score !== null ? ` · ${r.score}/100` : ''}
                        </strong>
                        <p className={s.muted}>{r.feedback}</p>
                      </div>
                    ))}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </LearnShell>
  );
}
