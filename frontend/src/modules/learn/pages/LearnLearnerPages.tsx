import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Button } from '../../../design-system/Button';
import { ButtonLink } from '../../../design-system/ButtonLink';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { Skeleton } from '../../../design-system/Skeleton';
import {
  enrolInCourse,
  getLearnCategories,
  getLearnCourseDetail,
  getLearnDashboard,
  getLearnResources,
  getLearnSaved,
  getMyEnrolments,
  removeLearnSaved,
  saveLearnItem,
  searchLearnCourses,
  submitCourseReview,
  updateLessonProgress,
} from '../../../shared/api/learn';
import { LearnShell, learnStyles as ui, useLearnLanguage } from '../components/LearnShell';
import { LANGUAGE_NAMES } from '../i18n/messages';

const labelize = (v: string) =>
  v
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

export function LearnHomePage() {
  const { lang, setLang, t } = useLearnLanguage();
  const dash = useQuery({ queryKey: ['learn', 'dashboard'], queryFn: getLearnDashboard });
  const d = dash.data;

  return (
    <LearnShell
      workspace="learner"
      title={t.navHome}
      lang={lang}
      onLangChange={setLang}
      action={<ButtonLink to="/learn/explore">{t.navExplore}</ButtonLink>}
    >
      {dash.isPending && <Skeleton height="10rem" rounded />}
      {dash.isError && (
        <Message tone="error" title="Could not load Learning Home">
          <p>{dash.error.message}</p>
        </Message>
      )}
      {d && (
        <>
          <div className={ui.stats}>
            <div className={ui.stat}>
              <span className={ui.statLabel}>Enrolled Courses</span>
              <strong className={ui.statValue}>{d.summary.enrolledCourses}</strong>
            </div>
            <div className={ui.stat}>
              <span className={ui.statLabel}>Active Courses</span>
              <strong className={ui.statValue}>{d.summary.activeCourses}</strong>
            </div>
            <div className={ui.stat}>
              <span className={ui.statLabel}>Completed</span>
              <strong className={ui.statValue}>{d.summary.completedCourses}</strong>
            </div>
            <div className={ui.stat}>
              <span className={ui.statLabel}>Lessons Completed</span>
              <strong className={ui.statValue}>{d.summary.lessonsCompleted}</strong>
            </div>
            <div className={ui.stat}>
              <span className={ui.statLabel}>Saved Items</span>
              <strong className={ui.statValue}>{d.summary.savedItems}</strong>
            </div>
          </div>

          <section className={ui.card}>
            <h2>{t.continueLearning}</h2>
            {d.continueLearning.length === 0 ? (
              <EmptyState
                title="No active enrolments yet"
                description="Enrol in a published course to track real lesson completion progress here."
                action={<ButtonLink to="/learn/explore">{t.navExplore}</ButtonLink>}
              />
            ) : (
              <ul className={ui.stack}>
                {d.continueLearning.map((e) => (
                  <li key={e.id} className={ui.box}>
                    <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                      <strong>
                        <Link to={`/learn/courses/${e.courseId}`}>{e.title}</Link>
                      </strong>
                      <span className={ui.badge}>
                        {e.completedLessons}/{e.totalLessons} lessons ({e.progressPercent}%)
                      </span>
                    </div>
                    <div className={ui.meter}>
                      <div className={ui.meterFill} style={{ width: `${e.progressPercent}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={ui.card}>
            <h2>Recommended Courses</h2>
            <p className={ui.muted}>{d.recommendationNote}</p>
            <div className={ui.grid}>
              {d.recommendedCourses.map((c) => (
                <div key={c.id} className={ui.box}>
                  <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <span className={ui.badge}>{LANGUAGE_NAMES[c.languageCode]}</span>
                    {c.isDemo && <span className={`${ui.badge} ${ui.badgeDemo}`}>Demo</span>}
                  </div>
                  <strong>
                    <Link to={`/learn/courses/${c.id}`}>{c.title}</Link>
                  </strong>
                  <p className={ui.muted}>
                    {c.instructor.displayName} · {labelize(c.difficulty)} · {c.estimatedMinutes} min
                  </p>
                  <div className={ui.row}>
                    <Link
                      className={ui.badge}
                      to={`/connect?shareTitle=${encodeURIComponent(c.title)}&shareUrl=${encodeURIComponent(`${window.location.origin}/learn/courses/${c.id}`)}`}
                      style={{ textDecoration: 'none' }}
                    >
                      Share to U Connect
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </LearnShell>
  );
}

export function LearnExplorePage() {
  const { lang, setLang, t } = useLearnLanguage();
  const qc = useQueryClient();
  const [filters, setFilters] = useState({
    q: '',
    categoryId: '',
    difficulty: '',
    language: '',
    courseType: '',
    sort: 'newest',
  });
  const [applied, setApplied] = useState(filters);

  const cats = useQuery({ queryKey: ['learn', 'categories'], queryFn: getLearnCategories });
  const courses = useQuery({
    queryKey: ['learn', 'courses', applied],
    queryFn: () => searchLearnCourses(applied),
  });

  const saveMut = useMutation({
    mutationFn: async ({ id, saved }: { id: string; saved: boolean }) => {
      if (saved) await removeLearnSaved('COURSE', id);
      else await saveLearnItem('COURSE', id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['learn', 'courses'] }),
  });

  return (
    <LearnShell workspace="learner" title={t.navExplore} lang={lang} onLangChange={setLang}>
      <section className={ui.card}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setApplied(filters);
          }}
        >
          <div className={ui.formGrid}>
            <label className={ui.field}>
              Search
              <input
                className={ui.input}
                value={filters.q}
                onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
                placeholder="Title, topic or instructor..."
              />
            </label>
            <label className={ui.field}>
              Category
              <select
                className={ui.select}
                value={filters.categoryId}
                onChange={(e) => setFilters((f) => ({ ...f, categoryId: e.target.value }))}
              >
                <option value="">All categories</option>
                {(cats.data?.items ?? []).map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.parentId ? `↳ ${c.name}` : c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={ui.field}>
              Difficulty
              <select
                className={ui.select}
                value={filters.difficulty}
                onChange={(e) => setFilters((f) => ({ ...f, difficulty: e.target.value }))}
              >
                <option value="">Any level</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </label>
            <label className={ui.field}>
              Course language
              <select
                className={ui.select}
                value={filters.language}
                onChange={(e) => setFilters((f) => ({ ...f, language: e.target.value }))}
              >
                <option value="">All languages</option>
                <option value="en">English</option>
                <option value="te">Telugu (తెలుగు)</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </label>
          </div>
          <div className={ui.row} style={{ marginTop: '0.8rem' }}>
            <Button type="submit">Apply Filters</Button>
            <Button
              variant="secondary"
              onClick={() => {
                const reset = {
                  q: '',
                  categoryId: '',
                  difficulty: '',
                  language: '',
                  courseType: '',
                  sort: 'newest',
                };
                setFilters(reset);
                setApplied(reset);
              }}
            >
              Clear
            </Button>
          </div>
        </form>
      </section>

      {courses.isPending && <Skeleton height="12rem" rounded />}
      {courses.data && (
        <section className={ui.card}>
          <h2>Courses ({courses.data.total})</h2>
          {courses.data.items.length === 0 ? (
            <EmptyState
              title="No matching courses"
              description="Try clearing filters or selecting another language."
            />
          ) : (
            <div className={ui.grid}>
              {courses.data.items.map((c) => (
                <div key={c.id} className={ui.box}>
                  <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <span className={ui.badge}>{LANGUAGE_NAMES[c.languageCode]}</span>
                    <div className={ui.row}>
                      {c.isDemo && <span className={`${ui.badge} ${ui.badgeDemo}`}>Demo</span>}
                      <span className={ui.badge}>{labelize(c.difficulty)}</span>
                    </div>
                  </div>
                  <h3 style={{ margin: 0 }}>
                    <Link to={`/learn/courses/${c.id}`}>{c.title}</Link>
                  </h3>
                  {c.subtitle && <p className={ui.muted}>{c.subtitle}</p>}
                  <p className={ui.muted}>
                    {c.instructor.displayName} · {c.estimatedMinutes} min
                    {c.rating ? ` · ${c.rating.avg}★ (${c.rating.count})` : ''}
                  </p>
                  <div className={ui.row}>
                    <ButtonLink to={`/learn/courses/${c.id}`}>
                      {c.enrolment ? 'Open Course' : 'View Details'}
                    </ButtonLink>
                    <Button
                      variant="secondary"
                      onClick={() => saveMut.mutate({ id: c.id, saved: c.saved })}
                    >
                      {c.saved ? 'Saved' : 'Save'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </LearnShell>
  );
}

export function LearnCourseDetailPage() {
  const { courseId = '' } = useParams();
  const { lang, setLang, t } = useLearnLanguage();
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const detail = useQuery({
    queryKey: ['learn', 'course', courseId],
    queryFn: () => getLearnCourseDetail(courseId),
    enabled: Boolean(courseId),
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['learn', 'course', courseId] });
    void qc.invalidateQueries({ queryKey: ['learn', 'dashboard'] });
    void qc.invalidateQueries({ queryKey: ['learn', 'enrolments'] });
  };

  const enrolMut = useMutation({ mutationFn: () => enrolInCourse(courseId), onSuccess: refresh });
  const progMut = useMutation({
    mutationFn: ({ enrolId, lessonId }: { enrolId: string; lessonId: string }) =>
      updateLessonProgress(enrolId, lessonId, 'COMPLETED'),
    onSuccess: refresh,
  });
  const revMut = useMutation({
    mutationFn: () => submitCourseReview(courseId, rating, comment),
    onSuccess: () => {
      setComment('');
      refresh();
    },
  });

  const c = detail.data;

  return (
    <LearnShell
      workspace="learner"
      title={c ? c.title : 'Course Details'}
      subtitle={c ? `${c.instructor.displayName} · ${LANGUAGE_NAMES[c.languageCode]}` : undefined}
      lang={lang}
      onLangChange={setLang}
      action={
        <ButtonLink to="/learn/explore" variant="secondary">
          Back to Catalogue
        </ButtonLink>
      }
    >
      {detail.isPending && <Skeleton height="12rem" rounded />}
      {detail.isError && (
        <Message tone="error" title="Course unavailable">
          <p>{detail.error.message}</p>
        </Message>
      )}
      {c && (
        <>
          <section className={ui.card}>
            <div className={ui.row} style={{ justifyContent: 'space-between' }}>
              <div className={ui.row}>
                <span className={ui.badge}>{labelize(c.difficulty)}</span>
                <span className={ui.badge}>{labelize(c.courseType)}</span>
                <span className={ui.badge}>{c.estimatedMinutes} min</span>
                <span className={`${ui.badge} ${ui.badgeOk}`}>
                  Instructor: {labelize(c.instructor.verificationStatus)}
                </span>
              </div>
              <div className={ui.row}>
                <ButtonLink
                  variant="secondary"
                  to={`/connect?shareTitle=${encodeURIComponent(c.title)}&shareUrl=${encodeURIComponent(`${window.location.origin}/learn/courses/${c.id}`)}`}
                >
                  Share to U Connect
                </ButtonLink>
                {!c.enrolment ? (
                  <Button onClick={() => enrolMut.mutate()} disabled={enrolMut.isPending}>
                    {t.enrolNow}
                  </Button>
                ) : (
                  <span className={`${ui.badge} ${ui.badgeOk}`}>
                    {labelize(c.enrolment.status)} · {c.enrolment.progressPercent}%
                  </span>
                )}
              </div>
            </div>
            <p style={{ margin: 0 }}>{c.description}</p>
            {c.enrolment && (
              <div className={ui.meter}>
                <div
                  className={ui.meterFill}
                  style={{ width: `${c.enrolment.progressPercent}%` }}
                />
              </div>
            )}
            {c.learningOutcomes.length > 0 && (
              <div>
                <h3>Learning Outcomes</h3>
                <ul>
                  {c.learningOutcomes.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className={ui.card}>
            <h2>Curriculum</h2>
            {c.modules.map((m) => (
              <div key={m.id} className={ui.box}>
                <h3 style={{ margin: 0 }}>{m.title}</h3>
                <ul className={ui.stack}>
                  {m.lessons.map((l) => (
                    <li key={l.id} className={ui.box}>
                      <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                        <span>
                          <strong>{l.title}</strong> ({labelize(l.lessonType)}, {l.durationMinutes}{' '}
                          min)
                          {l.isPreview && !c.enrolment && (
                            <span className={`${ui.badge}`} style={{ marginLeft: '0.5rem' }}>
                              {t.previewLesson}
                            </span>
                          )}
                        </span>
                        {c.enrolment &&
                          (l.progressStatus === 'COMPLETED' ? (
                            <span className={`${ui.badge} ${ui.badgeOk}`}>{t.completed}</span>
                          ) : (
                            <Button
                              variant="secondary"
                              onClick={() =>
                                progMut.mutate({ enrolId: c.enrolment!.id, lessonId: l.id })
                              }
                            >
                              {t.markComplete}
                            </Button>
                          ))}
                      </div>
                      {l.contentText ? (
                        <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{l.contentText}</p>
                      ) : (
                        <p className={ui.muted}>
                          Enrol in this course to unlock full lesson content.
                        </p>
                      )}
                      {l.mediaUrl && (
                        <a href={l.mediaUrl} target="_blank" rel="noopener noreferrer">
                          Open lesson media
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section className={ui.card}>
            <h2>Reviews ({c.reviews.length})</h2>
            {c.enrolment && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  revMut.mutate();
                }}
                className={ui.row}
              >
                <select
                  className={ui.select}
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} stars
                    </option>
                  ))}
                </select>
                <input
                  className={ui.input}
                  placeholder="Share honest feedback..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <Button type="submit">Submit Review</Button>
              </form>
            )}
            <ul className={ui.stack}>
              {c.reviews.map((r) => (
                <li key={r.id} className={ui.box}>
                  <strong>
                    {r.authorName} · {r.rating}★
                  </strong>
                  {r.comment && <p style={{ margin: 0 }}>{r.comment}</p>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </LearnShell>
  );
}

export function MyLearningPage() {
  const { lang, setLang, t } = useLearnLanguage();
  const enrols = useQuery({ queryKey: ['learn', 'enrolments'], queryFn: getMyEnrolments });

  return (
    <LearnShell workspace="learner" title={t.navMyLearning} lang={lang} onLangChange={setLang}>
      <section className={ui.card}>
        {enrols.data && enrols.data.items.length === 0 && (
          <EmptyState
            title="You are not enrolled in any courses yet"
            description="Browse the catalogue to start structured learning."
            action={<ButtonLink to="/learn/explore">{t.navExplore}</ButtonLink>}
          />
        )}
        <ul className={ui.stack}>
          {(enrols.data?.items ?? []).map((e) => (
            <li key={e.id} className={ui.box}>
              <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                <strong>
                  <Link to={`/learn/courses/${e.courseId}`}>{e.title}</Link>
                </strong>
                <span className={`${ui.badge} ${e.status === 'COMPLETED' ? ui.badgeOk : ''}`}>
                  {labelize(e.status)} · {e.progressPercent}%
                </span>
              </div>
              <p className={ui.muted}>
                {e.instructorName} · {e.completedLessons}/{e.totalLessons} lessons completed
              </p>
              <div className={ui.meter}>
                <div className={ui.meterFill} style={{ width: `${e.progressPercent}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </LearnShell>
  );
}

export function LearnResourcesPage() {
  const { lang, setLang, t } = useLearnLanguage();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const resources = useQuery({
    queryKey: ['learn', 'resources', q],
    queryFn: () => getLearnResources(q ? { q } : {}),
  });

  const saveMut = useMutation({
    mutationFn: async ({ id, saved }: { id: string; saved: boolean }) => {
      if (saved) await removeLearnSaved('RESOURCE', id);
      else await saveLearnItem('RESOURCE', id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['learn', 'resources'] }),
  });

  return (
    <LearnShell
      workspace="learner"
      title={t.navResources}
      lang={lang}
      onLangChange={setLang}
      action={
        <input
          className={ui.input}
          placeholder="Search resources..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      }
    >
      <div className={ui.grid}>
        {(resources.data?.items ?? []).map((r) => (
          <div key={r.id} className={ui.card}>
            <div className={ui.row} style={{ justifyContent: 'space-between' }}>
              <span className={ui.badge}>{labelize(r.resourceType)}</span>
              {r.isDemo && <span className={`${ui.badge} ${ui.badgeDemo}`}>Demo</span>}
            </div>
            <h3 style={{ margin: 0 }}>{r.title}</h3>
            <p className={ui.muted}>{r.description}</p>
            <div className={ui.row}>
              <a href={r.url} target="_blank" rel="noopener noreferrer">
                Open resource
              </a>
              <Link
                className={ui.badge}
                to={`/connect?shareTitle=${encodeURIComponent(r.title)}&shareUrl=${encodeURIComponent(r.url)}`}
                style={{ textDecoration: 'none' }}
              >
                Share to U Connect
              </Link>
              <Button
                variant="secondary"
                onClick={() => saveMut.mutate({ id: r.id, saved: r.saved })}
              >
                {r.saved ? 'Saved' : 'Save'}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </LearnShell>
  );
}

export function LearnSavedPage() {
  const { lang, setLang, t } = useLearnLanguage();
  const qc = useQueryClient();
  const saved = useQuery({ queryKey: ['learn', 'saved'], queryFn: getLearnSaved });

  const rmMut = useMutation({
    mutationFn: ({ type, id }: { type: 'COURSE' | 'RESOURCE'; id: string }) =>
      removeLearnSaved(type, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['learn', 'saved'] }),
  });

  return (
    <LearnShell workspace="learner" title={t.navSaved} lang={lang} onLangChange={setLang}>
      <section className={ui.card}>
        {saved.data && saved.data.items.length === 0 && (
          <EmptyState
            title="Nothing saved yet"
            description="Bookmark courses or external resources to keep them handy."
          />
        )}
        <ul className={ui.stack}>
          {(saved.data?.items ?? []).map((s) => (
            <li key={s.id} className={ui.box}>
              <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                <div>
                  <span className={ui.badge}>{labelize(s.targetType)}</span>{' '}
                  {s.course ? (
                    <Link to={`/learn/courses/${s.course.id}`}>
                      <strong>{s.course.title}</strong>
                    </Link>
                  ) : s.resource ? (
                    <a href={s.resource.url} target="_blank" rel="noopener noreferrer">
                      <strong>{s.resource.title}</strong>
                    </a>
                  ) : (
                    <strong>Saved item</strong>
                  )}
                </div>
                {(s.targetType === 'COURSE' || s.targetType === 'RESOURCE') && (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      rmMut.mutate({ type: s.targetType as 'COURSE' | 'RESOURCE', id: s.targetId })
                    }
                  >
                    Remove
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </LearnShell>
  );
}
