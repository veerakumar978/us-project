import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  type AttemptPayload,
  getCareerBridge,
  getLearnAssessments,
  getMyCertificates,
  startAssessmentAttempt,
  submitAssessmentAttempt,
  updateCareerBridgeSettings,
  verifyCertificatePublic,
} from '../../../shared/api/learnEcosystem';
import { Button } from '../../../design-system/Button';
import { LearnShell, learnStyles as s, useLearnLanguage } from '../components/LearnShell';

export function LearnAssessmentsPage() {
  const { lang, setLang } = useLearnLanguage();
  const qc = useQueryClient();
  const [attempt, setAttempt] = useState<AttemptPayload | null>(null);
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);

  const q = useQuery({ queryKey: ['learn', 'assessments'], queryFn: getLearnAssessments });

  const start = useMutation({
    mutationFn: (assessmentId: string) => startAssessmentAttempt(assessmentId),
    onSuccess: (payload) => {
      setAttempt(payload);
      setSelected({});
      setTexts({});
      setErr(null);
    },
    onError: (e: Error) => setErr(e.message),
  });

  const submit = useMutation({
    mutationFn: () => {
      if (!attempt) throw new Error('No active attempt');
      return submitAssessmentAttempt(
        attempt.attemptId,
        attempt.questions.map((ques) => ({
          questionId: ques.id,
          selectedOptionIds: selected[ques.id] ?? [],
          textAnswer: texts[ques.id] ?? '',
        })),
      );
    },
    onSuccess: (payload) => {
      setAttempt(payload);
      void qc.invalidateQueries({ queryKey: ['learn', 'assessments'] });
      void qc.invalidateQueries({ queryKey: ['learn', 'certs'] });
    },
    onError: (e: Error) => setErr(e.message),
  });

  return (
    <LearnShell
      workspace="learner"
      title="Assessments & Exams"
      subtitle="Deterministic objective evaluation and human instructor review for subjective answers (Zero AI)."
      lang={lang}
      onLangChange={setLang}
    >
      {err && <div className={s.box}>{err}</div>}
      {attempt ? (
        <section className={s.card}>
          <div className={s.row}>
            <h2>{attempt.title}</h2>
            <span className={s.badge}>Attempt #{attempt.attemptNumber}</span>
            <span className={s.badge}>{attempt.status}</span>
            <Button variant="secondary" onClick={() => setAttempt(null)}>
              Back to List
            </Button>
          </div>
          {attempt.result && (
            <div className={s.box}>
              <strong>
                Score: {attempt.result.earnedMarks} / {attempt.result.totalMarks} (
                {attempt.result.percentage}%) — {attempt.result.passed ? 'PASSED' : 'NOT PASSED'}
              </strong>
              {attempt.result.passed && (
                <p className={s.muted}>
                  A completion certificate and badge were issued to My Certificates.
                </p>
              )}
            </div>
          )}
          {attempt.status === 'PENDING_MANUAL_REVIEW' && (
            <div className={s.box}>
              Your answers have been submitted and are queued for human instructor grading.
            </div>
          )}
          <ul className={s.stack}>
            {attempt.questions.map((ques, idx) => (
              <li key={ques.id} className={s.box}>
                <strong>
                  Q{idx + 1}. ({ques.marks} pts · {ques.questionType}) {ques.prompt}
                </strong>
                {ques.options.length > 0 ? (
                  <div className={s.stack}>
                    {ques.options.map((opt) => {
                      const isMulti = ques.questionType === 'MULTI_SELECT';
                      const checked = (selected[ques.id] ?? []).includes(opt.id);
                      return (
                        <label key={opt.id} className={s.row}>
                          <input
                            type={isMulti ? 'checkbox' : 'radio'}
                            name={ques.id}
                            disabled={attempt.status !== 'IN_PROGRESS'}
                            checked={checked}
                            onChange={() => {
                              setSelected((prev) => {
                                const cur = prev[ques.id] ?? [];
                                return {
                                  ...prev,
                                  [ques.id]: isMulti
                                    ? checked
                                      ? cur.filter((id) => id !== opt.id)
                                      : [...cur, opt.id]
                                    : [opt.id],
                                };
                              });
                            }}
                          />
                          <span>
                            {opt.optionText}
                            {opt.isCorrect === true && ' ✓'}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <textarea
                    className={s.textarea}
                    disabled={attempt.status !== 'IN_PROGRESS'}
                    value={texts[ques.id] ?? ques.answer?.textAnswer ?? ''}
                    onChange={(e) => setTexts((prev) => ({ ...prev, [ques.id]: e.target.value }))}
                    placeholder="Write your response for human review…"
                  />
                )}
                {ques.explanation && <p className={s.muted}>Explanation: {ques.explanation}</p>}
              </li>
            ))}
          </ul>
          {attempt.status === 'IN_PROGRESS' && (
            <div>
              <Button onClick={() => submit.mutate()} disabled={submit.isPending}>
                Submit Assessment
              </Button>
            </div>
          )}
        </section>
      ) : (
        <div className={s.grid}>
          {q.data?.items.map((a) => (
            <article key={a.id} className={s.card}>
              <div className={s.row}>
                <span className={s.badge}>{a.assessmentType}</span>
                <span className={s.badge}>{a.durationMinutes} min</span>
                <span className={s.badge}>Pass {a.passingScorePercent}%</span>
              </div>
              <h3>{a.title}</h3>
              <p className={s.muted}>{a.description}</p>
              <p className={s.muted}>
                {a.questionCount} questions · Attempts {a.attemptsUsed}/{a.attemptLimit}
                {a.latestPercentage !== null ? ` · Latest: ${a.latestPercentage}%` : ''}
              </p>
              <Button
                onClick={() => start.mutate(a.id)}
                disabled={start.isPending || a.attemptsUsed >= a.attemptLimit}
              >
                {a.latestStatus === 'IN_PROGRESS' ? 'Resume Attempt' : 'Start Assessment'}
              </Button>
            </article>
          ))}
        </div>
      )}
    </LearnShell>
  );
}

export function LearnCertificatesPage() {
  const { lang, setLang } = useLearnLanguage();
  const q = useQuery({ queryKey: ['learn', 'certs'], queryFn: getMyCertificates });

  return (
    <LearnShell
      workspace="learner"
      title="My Certificates & Badges"
      subtitle="Internal platform completion records with public verification codes."
      lang={lang}
      onLangChange={setLang}
    >
      <section className={s.card}>
        <h2>Certificates</h2>
        {q.data?.certificates.length === 0 && (
          <p className={s.muted}>
            Complete a course, assessment, project, or path to earn a certificate.
          </p>
        )}
        <ul className={s.stack}>
          {q.data?.certificates.map((c) => (
            <li key={c.id} className={s.box}>
              <div className={s.row}>
                <span className={s.badge}>{c.certificateType}</span>
                <span className={`${s.badge} ${c.status === 'ACTIVE' ? s.badgeOk : s.badgeWarn}`}>
                  {c.status}
                </span>
                <strong>{c.certificateCode}</strong>
              </div>
              <strong>{c.title}</strong>
              <p className={s.muted}>{c.criteriaSummary}</p>
              <p className={s.muted}>{c.disclaimer}</p>
              <Link to={`/learn/verify/${c.certificateCode}`} className={s.switchLink}>
                Open Public Verification Page
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className={s.card}>
        <h2>Achievement Badges</h2>
        <div className={s.grid}>
          {q.data?.availableBadges.map((b) => {
            const earned = q.data.badges.some((eb) => eb.slug === b.slug);
            return (
              <div key={b.slug} className={s.box}>
                <span className={`${s.badge} ${earned ? s.badgeOk : ''}`}>
                  {earned ? 'Earned' : 'Locked'}
                </span>
                <strong>{b.name}</strong>
                <p className={s.muted}>{b.description}</p>
                <p className={s.muted}>Rule: {b.criteriaRule}</p>
              </div>
            );
          })}
        </div>
      </section>
    </LearnShell>
  );
}

export function PublicCertificateVerifyPage() {
  const { code = '' } = useParams();
  const q = useQuery({
    queryKey: ['learn', 'verify', code],
    queryFn: () => verifyCertificatePublic(code),
    enabled: Boolean(code),
  });

  return (
    <div className={s.content} style={{ maxWidth: 680, margin: '2rem auto', padding: '0 1rem' }}>
      <title>{`Verify Certificate ${code} – U LEARN`}</title>
      <section className={s.card}>
        <span className={s.eyebrow}>Public Certificate Verification · U LEARN</span>
        <h1 className={s.title}>Code: {code.toUpperCase()}</h1>
        {q.isPending && <p className={s.muted}>Checking record…</p>}
        {q.data && (
          <div className={s.box}>
            <span className={`${s.badge} ${q.data.outcome === 'VALID' ? s.badgeOk : s.badgeWarn}`}>
              {q.data.outcome}
            </span>
            {q.data.outcome === 'NOT_FOUND' ? (
              <p>{q.data.message}</p>
            ) : (
              <>
                <strong>{q.data.title}</strong>
                <p>Awarded to: {q.data.learnerName}</p>
                <p className={s.muted}>Issuing authority: {q.data.issuingOrganisation}</p>
                <p className={s.muted}>Criteria: {q.data.criteriaSummary}</p>
                {q.data.revocationReason && <p>Revocation reason: {q.data.revocationReason}</p>}
                <p className={s.muted}>{q.data.disclaimer}</p>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export function CareerBridgePage() {
  const { lang, setLang } = useLearnLanguage();
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['learn', 'bridge'], queryFn: getCareerBridge });

  const save = useMutation({
    mutationFn: updateCareerBridgeSettings,
    onSuccess: () => {
      setNotice('Visibility preferences saved.');
      void qc.invalidateQueries({ queryKey: ['learn', 'bridge'] });
    },
  });

  const handleToggle = (key: keyof NonNullable<typeof q.data>['settings'], val: boolean) => {
    if (!q.data) return;
    save.mutate({ ...q.data.settings, [key]: val });
  };

  return (
    <LearnShell
      workspace="learner"
      title="Career Bridge & Learning Portfolio"
      subtitle="Control which achievements are eligible to share with U CAREER, U CONNECT and U FREELANCING."
      lang={lang}
      onLangChange={setLang}
    >
      {notice && <div className={s.box}>{notice}</div>}
      {q.data && (
        <>
          <section className={s.card}>
            <h2>Sharing Controls</h2>
            <p className={s.muted}>{q.data.integrationNote}</p>
            {(
              [
                ['shareCourses', 'Share completed courses'],
                ['shareProjects', 'Share approved projects'],
                ['shareAssessments', 'Share assessment outcomes'],
                ['shareCertificates', 'Share active certificates'],
                ['shareBadges', 'Share achievement badges'],
                ['publicPortfolioEnabled', 'Enable public learning portfolio'],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className={s.row}>
                <input
                  type="checkbox"
                  checked={q.data.settings[k]}
                  onChange={(e) => handleToggle(k, e.target.checked)}
                />
                <span>{label}</span>
              </label>
            ))}
          </section>
          <section className={s.card}>
            <h2>Ready Portfolio Summary</h2>
            <div className={s.stats}>
              <div className={s.stat}>
                <span className={s.statLabel}>Courses Completed</span>
                <span className={s.statValue}>{q.data.summary.completedCourses.length}</span>
              </div>
              <div className={s.stat}>
                <span className={s.statLabel}>Projects Completed</span>
                <span className={s.statValue}>{q.data.summary.completedProjects.length}</span>
              </div>
              <div className={s.stat}>
                <span className={s.statLabel}>Active Certificates</span>
                <span className={s.statValue}>{q.data.summary.activeCertificates.length}</span>
              </div>
              <div className={s.stat}>
                <span className={s.statLabel}>Badges Earned</span>
                <span className={s.statValue}>{q.data.summary.badges.length}</span>
              </div>
            </div>
          </section>
        </>
      )}
    </LearnShell>
  );
}
