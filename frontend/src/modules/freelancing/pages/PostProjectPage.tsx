import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import { getSkills } from '../../../shared/api/identity';
import {
  type BudgetType,
  type ExperienceLevel,
  freelanceApi,
  type WorkMode,
} from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import styles from '../freelance.module.css';

export function PostProjectPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: ['freelance', 'categories'],
    queryFn: freelanceApi.categories,
  });
  const skills = useQuery({ queryKey: ['identity', 'skills'], queryFn: getSkills });

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [budgetType, setBudgetType] = useState<BudgetType>('FIXED');
  const [budgetMin, setBudgetMin] = useState('500');
  const [budgetMax, setBudgetMax] = useState('1200');
  const [currency, setCurrency] = useState('USD');
  const [deadline, setDeadline] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('MID');
  const [workMode, setWorkMode] = useState<WorkMode>('REMOTE');
  const [selectedSkills, setSelectedSkills] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function toggleSkill(id: number) {
    setSelectedSkills((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function submit(status: 'OPEN' | 'DRAFT') {
    const catId = Number(categoryId || categories.data?.items[0]?.id);
    if (!catId) {
      setError('Select a category first.');
      return;
    }
    if (title.trim().length < 5 || description.trim().length < 20) {
      setError('Enter a clear title (5+ chars) and project description (20+ chars).');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await freelanceApi.createProject({
        categoryId: catId,
        title: title.trim(),
        description: description.trim(),
        budgetType,
        budgetMinCents:
          budgetType === 'NEGOTIABLE' ? null : Math.round(Number(budgetMin || 0) * 100) || null,
        budgetMaxCents:
          budgetType === 'RANGE' ? Math.round(Number(budgetMax || 0) * 100) || null : null,
        currency,
        deadline: deadline || null,
        experienceLevel,
        workMode,
        skillIds: selectedSkills.slice(0, 10),
        status,
      });
      await queryClient.invalidateQueries({ queryKey: ['freelance'] });
      navigate(`/freelancing/projects/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish project.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <FreelanceShell
      title="Post a Project"
      subtitle="Share scope, budget, and timeline so qualified freelancers can submit proposals."
      breadcrumbs={[
        { label: 'U Freelancing', to: '/freelancing' },
        { label: 'My Projects', to: '/freelancing/my-projects' },
        { label: 'Post a Project' },
      ]}
    >
      <div className={styles.card}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit('OPEN');
          }}
          className={styles.form}
        >
          <label className={styles.field}>
            <span className={styles.label}>Project title</span>
            <input
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Build responsive SaaS marketing website"
              required
            />
          </label>

          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Category</span>
              <select
                className={styles.select}
                value={categoryId || String(categories.data?.items[0]?.id ?? '')}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {(categories.data?.items ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Experience level</span>
              <select
                className={styles.select}
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
              >
                <option value="ENTRY">Entry</option>
                <option value="MID">Mid</option>
                <option value="SENIOR">Senior</option>
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Work mode</span>
              <select
                className={styles.select}
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
              >
                <option value="REMOTE">Remote</option>
                <option value="HYBRID">Hybrid</option>
                <option value="ONSITE">Onsite</option>
              </select>
            </label>
          </div>

          <label className={styles.field}>
            <span className={styles.label}>Project description</span>
            <textarea
              className={styles.textarea}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain goals, deliverables, timeline expectations, and any technical context…"
              required
            />
          </label>

          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Budget type</span>
              <select
                className={styles.select}
                value={budgetType}
                onChange={(e) => setBudgetType(e.target.value as BudgetType)}
              >
                <option value="FIXED">Fixed budget</option>
                <option value="RANGE">Budget range</option>
                <option value="NEGOTIABLE">Negotiable</option>
              </select>
            </label>
            {budgetType !== 'NEGOTIABLE' && (
              <label className={styles.field}>
                <span className={styles.label}>
                  {budgetType === 'RANGE' ? 'Min budget' : 'Budget'}
                </span>
                <input
                  className={styles.input}
                  type="number"
                  min="1"
                  value={budgetMin}
                  onChange={(e) => setBudgetMin(e.target.value)}
                />
              </label>
            )}
            {budgetType === 'RANGE' && (
              <label className={styles.field}>
                <span className={styles.label}>Max budget</span>
                <input
                  className={styles.input}
                  type="number"
                  min="1"
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(e.target.value)}
                />
              </label>
            )}
            <label className={styles.field}>
              <span className={styles.label}>Currency</span>
              <select
                className={styles.select}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                <option value="USD">USD</option>
                <option value="INR">INR</option>
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Deadline (optional)</span>
              <input
                className={styles.input}
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </label>
          </div>

          {skills.data && skills.data.length > 0 && (
            <div className={styles.field}>
              <span className={styles.label}>Required skills (select up to 10)</span>
              <div className={styles.row}>
                {skills.data.slice(0, 16).map((skill) => {
                  const active = selectedSkills.includes(skill.id);
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      className={`${styles.pill} ${active ? styles.pillTeal : ''}`}
                      style={{
                        cursor: 'pointer',
                        border: active ? '1px solid #1765e8' : '1px solid rgba(20,36,72,0.12)',
                      }}
                      onClick={() => toggleSkill(skill.id)}
                    >
                      {skill.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {error && <Message tone="error" title={error} />}

          <div className={styles.row}>
            <Button type="submit" disabled={busy}>
              {busy ? 'Publishing…' : 'Publish project'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => void submit('DRAFT')}
            >
              Save draft
            </Button>
          </div>
        </form>
      </div>
    </FreelanceShell>
  );
}
