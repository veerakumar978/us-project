import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../../design-system/Button';
import { ButtonLink } from '../../../design-system/ButtonLink';
import { Message } from '../../../design-system/Message';
import {
  addCourseModule,
  addModuleLesson,
  createInstructorCourse,
  getInstructorCourse,
  getInstructorCourses,
  getInstructorDashboard,
  getLearnCategories,
  submitCourseForReview,
} from '../../../shared/api/learn';
import { LearnShell, learnStyles as ui } from '../components/LearnShell';

export function InstructorDashboardPage() {
  const dash = useQuery({
    queryKey: ['learn', 'instructor', 'dash'],
    queryFn: getInstructorDashboard,
  });
  const d = dash.data;
  return (
    <LearnShell
      workspace="instructor"
      title="Creator Studio Dashboard"
      subtitle="Manage structured courses, curricula, publishing requests and real enrolment metrics."
      action={<ButtonLink to="/instructor/courses/new">Create Course</ButtonLink>}
    >
      {dash.isError && (
        <Message tone="error" title="Instructor access required">
          <p>{dash.error.message}</p>
        </Message>
      )}
      {d && (
        <div className={ui.stats}>
          <div className={ui.stat}>
            <span className={ui.statLabel}>Total Courses</span>
            <strong className={ui.statValue}>{d.totalCourses}</strong>
          </div>
          <div className={ui.stat}>
            <span className={ui.statLabel}>Published</span>
            <strong className={ui.statValue}>{d.publishedCourses}</strong>
          </div>
          <div className={ui.stat}>
            <span className={ui.statLabel}>Pending Review</span>
            <strong className={ui.statValue}>{d.pendingReview}</strong>
          </div>
          <div className={ui.stat}>
            <span className={ui.statLabel}>Total Enrolments</span>
            <strong className={ui.statValue}>{d.totalEnrolments}</strong>
          </div>
          <div className={ui.stat}>
            <span className={ui.statLabel}>Completions</span>
            <strong className={ui.statValue}>{d.totalCompletions}</strong>
          </div>
        </div>
      )}
    </LearnShell>
  );
}

export function InstructorCoursesPage() {
  const courses = useQuery({
    queryKey: ['learn', 'instructor', 'courses'],
    queryFn: getInstructorCourses,
  });
  return (
    <LearnShell
      workspace="instructor"
      title="My Courses"
      action={<ButtonLink to="/instructor/courses/new">Create Course</ButtonLink>}
    >
      <section className={ui.card}>
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Language</th>
                <th>Enrolments</th>
                <th>Version</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {(courses.data?.items ?? []).map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.title}</strong>
                  </td>
                  <td>
                    <span className={ui.badge}>{c.status}</span>
                  </td>
                  <td>{c.languageCode.toUpperCase()}</td>
                  <td>{c.enrolmentCount}</td>
                  <td>v{c.version}</td>
                  <td>
                    <Link to={`/instructor/courses/${c.id}`}>Open editor</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </LearnShell>
  );
}

export function CreateCoursePage() {
  const navigate = useNavigate();
  const cats = useQuery({ queryKey: ['learn', 'categories'], queryFn: getLearnCategories });
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    categoryId: '',
    languageCode: 'en',
    difficulty: 'BEGINNER',
    courseType: 'TEXT',
    estimatedMinutes: '60',
  });

  const createMut = useMutation({
    mutationFn: () =>
      createInstructorCourse({
        title: form.title,
        subtitle: form.subtitle,
        description: form.description,
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        languageCode: form.languageCode,
        difficulty: form.difficulty,
        courseType: form.courseType,
        estimatedMinutes: Number(form.estimatedMinutes) || 60,
      }),
    onSuccess: (created) => navigate(`/instructor/courses/${created.id}`),
  });

  return (
    <LearnShell workspace="instructor" title="Create New Course">
      <section className={ui.card}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate();
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
        >
          <div className={ui.formGrid}>
            <label className={ui.field}>
              Title
              <input
                className={ui.input}
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </label>
            <label className={ui.field}>
              Category
              <select
                className={ui.select}
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              >
                <option value="">Select category…</option>
                {(cats.data?.items ?? []).map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={ui.field}>
              Language
              <select
                className={ui.select}
                value={form.languageCode}
                onChange={(e) => setForm((f) => ({ ...f, languageCode: e.target.value }))}
              >
                <option value="en">English</option>
                <option value="te">Telugu (తెలుగు)</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </label>
            <label className={ui.field}>
              Difficulty
              <select
                className={ui.select}
                value={form.difficulty}
                onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value }))}
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </label>
          </div>
          <label className={ui.field}>
            Subtitle
            <input
              className={ui.input}
              value={form.subtitle}
              onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
            />
          </label>
          <label className={ui.field}>
            Description (min 20 characters)
            <textarea
              className={ui.textarea}
              required
              minLength={20}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </label>
          {createMut.isError && (
            <Message tone="error" title="Error">
              <p>{createMut.error.message}</p>
            </Message>
          )}
          <Button type="submit" disabled={createMut.isPending}>
            Create Draft Course
          </Button>
        </form>
      </section>
    </LearnShell>
  );
}

export function InstructorCourseEditorPage() {
  const { courseId = '' } = useParams();
  const qc = useQueryClient();
  const [modTitle, setModTitle] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonText, setLessonText] = useState('');
  const [targetMod, setTargetMod] = useState('');

  const course = useQuery({
    queryKey: ['learn', 'instructor', 'course', courseId],
    queryFn: () => getInstructorCourse(courseId),
    enabled: Boolean(courseId),
  });
  const refresh = () =>
    qc.invalidateQueries({ queryKey: ['learn', 'instructor', 'course', courseId] });

  const modMut = useMutation({
    mutationFn: () => addCourseModule(courseId, modTitle),
    onSuccess: () => {
      setModTitle('');
      void refresh();
    },
  });
  const lessonMut = useMutation({
    mutationFn: (moduleId: string) =>
      addModuleLesson(moduleId, {
        title: lessonTitle,
        contentText: lessonText,
        lessonType: 'TEXT',
      }),
    onSuccess: () => {
      setLessonTitle('');
      setLessonText('');
      setTargetMod('');
      void refresh();
    },
  });
  const submitMut = useMutation({
    mutationFn: () => submitCourseForReview(courseId, 'Submitted from Creator Studio'),
    onSuccess: refresh,
  });

  const c = course.data;
  return (
    <LearnShell
      workspace="instructor"
      title={c ? c.title : 'Course Editor'}
      subtitle={c ? `Status: ${c.status} · Version v${c.version}` : undefined}
      action={
        c && (c.status === 'DRAFT' || c.status === 'REJECTED') ? (
          <Button onClick={() => submitMut.mutate()}>Submit for Admin Review</Button>
        ) : undefined
      }
    >
      {submitMut.isError && (
        <Message tone="error" title="Cannot submit">
          <p>{submitMut.error.message}</p>
        </Message>
      )}
      {c && (
        <>
          <div className={ui.stats}>
            <div className={ui.stat}>
              <span className={ui.statLabel}>Enrolments</span>
              <strong className={ui.statValue}>{c.analytics.totalEnrolments}</strong>
            </div>
            <div className={ui.stat}>
              <span className={ui.statLabel}>Active</span>
              <strong className={ui.statValue}>{c.analytics.activeLearners}</strong>
            </div>
            <div className={ui.stat}>
              <span className={ui.statLabel}>Completed</span>
              <strong className={ui.statValue}>{c.analytics.completedLearners}</strong>
            </div>
          </div>

          <section className={ui.card}>
            <h2>Curriculum Builder</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (modTitle.trim()) modMut.mutate();
              }}
              className={ui.row}
            >
              <input
                className={ui.input}
                placeholder="New module title..."
                value={modTitle}
                onChange={(e) => setModTitle(e.target.value)}
              />
              <Button type="submit">Add Module</Button>
            </form>
            <ul className={ui.stack}>
              {c.modules.map((m) => (
                <li key={m.id} className={ui.box}>
                  <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <strong>{m.title}</strong>
                    <Button variant="secondary" onClick={() => setTargetMod(m.id)}>
                      + Add Lesson
                    </Button>
                  </div>
                  <ul>
                    {m.lessons.map((l) => (
                      <li key={l.id}>
                        {l.title} ({l.durationMinutes} min)
                      </li>
                    ))}
                  </ul>
                  {targetMod === m.id && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        lessonMut.mutate(m.id);
                      }}
                      style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
                    >
                      <input
                        className={ui.input}
                        required
                        placeholder="Lesson title"
                        value={lessonTitle}
                        onChange={(e) => setLessonTitle(e.target.value)}
                      />
                      <textarea
                        className={ui.textarea}
                        placeholder="Lesson text..."
                        value={lessonText}
                        onChange={(e) => setLessonText(e.target.value)}
                      />
                      <Button type="submit">Save Lesson</Button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </LearnShell>
  );
}
