import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '../../../../design-system/Button';
import { EmptyState } from '../../../../design-system/EmptyState';
import {
  analyzeSkillGap,
  compareScenarios,
  createRoadmap,
  deleteRoadmap,
  getInterviewQuestions,
  getMyRoadmaps,
  getMyScenarios,
  getRoleBlueprints,
  saveInterviewPractice,
  saveScenario,
  type ScenarioComparisonResult,
  trackLearningResource,
  updateRoadmapStep,
} from '../../../../shared/api/career';
import { CareerShell } from '../../components/CareerShell';
import { formatDate, labelize } from '../../components/careerFormat';
import {
  careerStyles as ui,
  ProgressMeter,
  SectionCard,
  StatCard,
  StatusBadge,
} from '../../components/CareerUi';

export function CareerTwinPage() {
  const qc = useQueryClient();
  const [roleId, setRoleId] = useState('');
  const [horizon, setHorizon] = useState('12');

  const blueprints = useQuery({ queryKey: ['career', 'blueprints'], queryFn: getRoleBlueprints });
  const roadmaps = useQuery({ queryKey: ['career', 'roadmaps'], queryFn: getMyRoadmaps });

  const createMut = useMutation({
    mutationFn: () =>
      createRoadmap({ roleBlueprintId: roleId, horizonMonths: Number(horizon) || 12 }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'roadmaps'] }),
  });

  const stepMut = useMutation({
    mutationFn: ({
      roadmapId,
      stepId,
      status,
    }: {
      roadmapId: string;
      stepId: string;
      status: string;
    }) => updateRoadmapStep(roadmapId, stepId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'roadmaps'] }),
  });

  const delMut = useMutation({
    mutationFn: deleteRoadmap,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'roadmaps'] }),
  });

  return (
    <CareerShell
      workspace="candidate"
      title="Career Twin"
      subtitle="Transparent, rules-based career roadmap builder (POC — not generative AI)."
    >
      <SectionCard
        title="Generate a Development Roadmap"
        subtitle="Compares your current Career DNA skills against illustrative role blueprints"
      >
        <p className={ui.disclaimer}>
          POC rules-based engine: recommendations are computed deterministically from your linked
          Career DNA skills vs. configured role requirements. Future conversational AI features are
          kept separate.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (roleId) createMut.mutate();
          }}
          className={ui.row}
        >
          <select
            className={ui.select}
            required
            aria-label="Target role blueprint"
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
          >
            <option value="">Choose a target role…</option>
            {(blueprints.data?.items ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.title} ({labelize(b.seniority)})
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            max="120"
            className={ui.input}
            aria-label="Horizon months"
            style={{ width: '9rem' }}
            value={horizon}
            onChange={(e) => setHorizon(e.target.value)}
          />
          <Button type="submit" disabled={createMut.isPending}>
            Generate Roadmap
          </Button>
        </form>
      </SectionCard>

      {roadmaps.data && roadmaps.data.items.length === 0 && (
        <EmptyState
          title="No roadmaps yet"
          description="Pick a target role above to generate your first editable step-by-step roadmap."
        />
      )}

      {(roadmaps.data?.items ?? []).map((rm) => {
        const done = rm.steps.filter((s) => s.status === 'COMPLETED').length;
        const pct = rm.steps.length > 0 ? Math.round((done / rm.steps.length) * 100) : 0;
        return (
          <SectionCard
            key={rm.id}
            title={rm.targetRoleTitle}
            subtitle={`${rm.horizonMonths}-month horizon · ${done} of ${rm.steps.length} steps completed`}
            action={
              <Button variant="secondary" onClick={() => delMut.mutate(rm.id)}>
                Delete Roadmap
              </Button>
            }
          >
            <ProgressMeter value={pct} label={`${rm.targetRoleTitle} progress`} />
            <ul className={ui.listStack}>
              {rm.steps.map((st) => (
                <li key={st.id} className={ui.itemBox}>
                  <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                    <strong>
                      {st.stepOrder}. {st.title}
                    </strong>
                    <select
                      className={ui.select}
                      aria-label={`Status for ${st.title}`}
                      value={st.status}
                      onChange={(e) =>
                        stepMut.mutate({
                          roadmapId: rm.id,
                          stepId: st.id,
                          status: e.target.value,
                        })
                      }
                    >
                      <option value="NOT_STARTED">Not Started</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="SKIPPED">Skipped</option>
                    </select>
                  </div>
                  <p className={ui.muted}>{st.description}</p>
                  <p className={ui.muted}>
                    <strong>Why recommended:</strong> {st.rationale}
                  </p>
                  {st.resource && (
                    <a href={st.resource.url} target="_blank" rel="noopener noreferrer">
                      Resource: {st.resource.title}{' '}
                      {st.resource.isFallbackCatalog ? '(Fallback Catalog)' : ''}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </SectionCard>
        );
      })}
    </CareerShell>
  );
}

export function SkillGapPage() {
  const qc = useQueryClient();
  const [roleId, setRoleId] = useState('');
  const blueprints = useQuery({ queryKey: ['career', 'blueprints'], queryFn: getRoleBlueprints });
  const activeRole = roleId || blueprints.data?.items[0]?.id || '';

  const gap = useQuery({
    queryKey: ['career', 'skill-gap', activeRole],
    queryFn: () => analyzeSkillGap({ roleBlueprintId: activeRole }),
    enabled: Boolean(activeRole),
  });

  const trackMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      trackLearningResource(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'skill-gap', activeRole] }),
  });

  return (
    <CareerShell
      workspace="candidate"
      title="Skill Gap → Learning → Job Loop"
      subtitle="Identify missing competencies, explore learning resources, and strengthen your Career DNA."
    >
      <SectionCard title="Choose Target Role">
        <select
          className={ui.select}
          aria-label="Target role for skill gap analysis"
          value={activeRole}
          onChange={(e) => setRoleId(e.target.value)}
        >
          {(blueprints.data?.items ?? []).map((b) => (
            <option key={b.id} value={b.id}>
              {b.title} ({labelize(b.seniority)})
            </option>
          ))}
        </select>
      </SectionCard>

      {gap.data && (
        <>
          <SectionCard title={`Competency Snapshot: ${gap.data.targetTitle}`}>
            <p className={ui.disclaimer}>{gap.data.engineNote}</p>
            <div className={ui.statGrid}>
              <StatCard label="Strong Evidence" value={gap.data.summary.strongEvidence} />
              <StatCard label="Needs Evidence" value={gap.data.summary.needsEvidence} />
              <StatCard label="Missing" value={gap.data.summary.missing} />
            </div>
            <div className={ui.tableWrap}>
              <table className={ui.table}>
                <thead>
                  <tr>
                    <th>Skill</th>
                    <th>Importance</th>
                    <th>Current Status</th>
                    <th>Rationale</th>
                  </tr>
                </thead>
                <tbody>
                  {gap.data.skills.map((s) => (
                    <tr key={s.skillId}>
                      <td>
                        <strong>{s.skillName}</strong>
                      </td>
                      <td>{labelize(s.importance)}</td>
                      <td>
                        <StatusBadge status={s.currentStatus} />
                      </td>
                      <td>{s.rationale}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <SectionCard
            title="Recommended Learning Resources"
            subtitle="Source: Fallback catalog (U Learn live integration boundary)"
          >
            {gap.data.recommendations.length === 0 ? (
              <p className={ui.muted}>No skill gaps detected for this role.</p>
            ) : (
              <div className={ui.splitGrid}>
                {gap.data.recommendations.map((r) => (
                  <div key={r.id} className={ui.itemBox}>
                    <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                      <strong>{r.title}</strong>
                      <StatusBadge status="DEMO" label="Fallback Catalog" tone="demo" />
                    </div>
                    <p className={ui.muted}>
                      {r.provider} · {r.skillName} · {labelize(r.level)}
                    </p>
                    <p className={ui.muted}>{r.reason}</p>
                    <div className={ui.row} style={{ justifyContent: 'space-between' }}>
                      <a href={r.url} target="_blank" rel="noopener noreferrer">
                        Open resource
                      </a>
                      <select
                        className={ui.select}
                        aria-label={`Progress for ${r.title}`}
                        value={r.trackingStatus}
                        onChange={(e) => trackMut.mutate({ id: r.id, status: e.target.value })}
                      >
                        <option value="SUGGESTED">Suggested</option>
                        <option value="SAVED">Saved</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="DISMISSED">Dismissed</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </>
      )}
    </CareerShell>
  );
}

export function InterviewArenaPage() {
  const qc = useQueryClient();
  const [cat, setCat] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [ratingDraft, setRatingDraft] = useState<Record<string, number>>({});

  const questions = useQuery({
    queryKey: ['career', 'arena', cat, savedOnly],
    queryFn: () => getInterviewQuestions({ category: cat || undefined, savedOnly }),
  });

  const practiceMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      saveInterviewPractice(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['career', 'arena'] }),
  });

  return (
    <CareerShell
      workspace="candidate"
      title="Interview Arena"
      subtitle="Practice technical, behavioural, and communication questions and track your self-assessments."
    >
      <SectionCard title="Filter Questions">
        <div className={ui.row}>
          {['', 'TECHNICAL', 'BEHAVIOURAL', 'COMMUNICATION'].map((c) => (
            <Button
              key={c || 'ALL'}
              variant={cat === c ? 'primary' : 'secondary'}
              onClick={() => setCat(c)}
            >
              {c ? labelize(c) : 'All categories'}
            </Button>
          ))}
          <label className={ui.row}>
            <input
              type="checkbox"
              checked={savedOnly}
              onChange={(e) => setSavedOnly(e.target.checked)}
            />
            Saved only
          </label>
        </div>
      </SectionCard>

      <ul className={ui.listStack}>
        {(questions.data?.items ?? []).map((q) => (
          <li key={q.id} className={ui.itemBox}>
            <div className={ui.row} style={{ justifyContent: 'space-between' }}>
              <div className={ui.row}>
                <StatusBadge status="CAT" label={labelize(q.category)} tone="info" />
                <StatusBadge status="DIFF" label={labelize(q.difficulty)} tone="neutral" />
                {q.roleTitle && <span className={ui.muted}>{q.roleTitle}</span>}
              </div>
              <Button
                variant="secondary"
                onClick={() => practiceMut.mutate({ id: q.id, body: { saved: !q.saved } })}
              >
                {q.saved ? 'Saved' : 'Save question'}
              </Button>
            </div>
            <strong>{q.prompt}</strong>
            <p className={ui.muted}>
              <strong>Guidance:</strong> {q.guidanceNotes}
            </p>
            {q.learningUrl && (
              <a href={q.learningUrl} target="_blank" rel="noopener noreferrer">
                Reference learning link
              </a>
            )}
            <textarea
              className={ui.textarea}
              placeholder="Write your practice answer notes..."
              value={notesDraft[q.id] ?? q.responseNotes ?? ''}
              onChange={(e) => setNotesDraft((d) => ({ ...d, [q.id]: e.target.value }))}
            />
            <div className={ui.row} style={{ justifyContent: 'space-between' }}>
              <div className={ui.row}>
                <select
                  className={ui.select}
                  aria-label="Self assessment rating"
                  value={ratingDraft[q.id] ?? q.selfRating ?? 3}
                  onChange={(e) =>
                    setRatingDraft((r) => ({ ...r, [q.id]: Number(e.target.value) }))
                  }
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      Confidence: {n}/5
                    </option>
                  ))}
                </select>
                <Button
                  onClick={() =>
                    practiceMut.mutate({
                      id: q.id,
                      body: {
                        practiced: true,
                        selfRating: ratingDraft[q.id] ?? q.selfRating ?? 3,
                        responseNotes: notesDraft[q.id] ?? q.responseNotes ?? '',
                      },
                    })
                  }
                >
                  Record Practice
                </Button>
              </div>
              <span className={ui.muted}>
                Practiced {q.practiceCount} time(s)
                {q.lastPracticedAt ? ` · Last ${formatDate(q.lastPracticedAt)}` : ''}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </CareerShell>
  );
}

export function CareerSimulatorPage() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [result, setResult] = useState<ScenarioComparisonResult | null>(null);

  const blueprints = useQuery({ queryKey: ['career', 'blueprints'], queryFn: getRoleBlueprints });
  const saved = useQuery({ queryKey: ['career', 'scenarios'], queryFn: getMyScenarios });

  const compareMut = useMutation({
    mutationFn: () => compareScenarios(selected),
    onSuccess: (data) => setResult(data),
  });

  const saveMut = useMutation({
    mutationFn: () =>
      saveScenario({ title: title || 'Career Comparison', roleBlueprintIds: selected }),
    onSuccess: () => {
      setTitle('');
      void qc.invalidateQueries({ queryKey: ['career', 'scenarios'] });
    },
  });

  return (
    <CareerShell
      workspace="candidate"
      title="Career Scenario Simulator"
      subtitle="Compare up to four career paths side by side using illustrative skill requirements."
    >
      <SectionCard title="Select 1–4 Roles to Compare">
        <p className={ui.disclaimer}>
          Illustrative guidance only. No guaranteed salary figures or employment outcomes are
          predicted.
        </p>
        <div className={ui.formGrid}>
          {(blueprints.data?.items ?? []).map((b) => (
            <label key={b.id} className={ui.itemBox} style={{ cursor: 'pointer' }}>
              <div className={ui.row}>
                <input
                  type="checkbox"
                  checked={selected.includes(b.id)}
                  onChange={(e) => {
                    if (e.target.checked && selected.length < 4) {
                      setSelected((s) => [...s, b.id]);
                    } else if (!e.target.checked) {
                      setSelected((s) => s.filter((id) => id !== b.id));
                    }
                  }}
                />
                <strong>{b.title}</strong>
              </div>
              <span className={ui.muted}>
                {b.category} · {labelize(b.seniority)}
              </span>
            </label>
          ))}
        </div>
        <div className={ui.row}>
          <Button
            disabled={selected.length === 0 || compareMut.isPending}
            onClick={() => compareMut.mutate()}
          >
            Compare Selected ({selected.length})
          </Button>
          <input
            className={ui.input}
            placeholder="Scenario title to save..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Button
            variant="secondary"
            disabled={selected.length === 0 || !title.trim()}
            onClick={() => saveMut.mutate()}
          >
            Save Scenario
          </Button>
        </div>
      </SectionCard>

      {result && (
        <div className={ui.splitGrid}>
          {result.items.map((item) => (
            <SectionCard
              key={item.roleBlueprintId}
              title={item.title}
              subtitle={labelize(item.seniority)}
            >
              <p className={ui.muted}>{item.summary}</p>
              <div className={ui.row}>
                <StatusBadge
                  status="SUPPORTED"
                  label={`${item.skillSummary.strongEvidence} strong`}
                />
                <StatusBadge
                  status="NEEDS_EVIDENCE"
                  label={`${item.skillSummary.needsEvidence} need proof`}
                />
                <StatusBadge status="MISSING" label={`${item.skillSummary.missing} to learn`} />
              </div>
              <p className={ui.muted}>
                <strong>Skills to develop:</strong>{' '}
                {item.skillsToDevelop.map((s) => s.skillName).join(', ') || 'None'}
              </p>
              <p className={ui.muted}>
                <strong>Next roles:</strong> {item.nextRoles.join(' → ')}
              </p>
            </SectionCard>
          ))}
        </div>
      )}

      {(saved.data?.items ?? []).length > 0 && (
        <SectionCard title="Saved Scenarios">
          <ul className={ui.listStack}>
            {saved.data!.items.map((sc) => (
              <li key={sc.id} className={ui.itemBox}>
                <strong>{sc.title}</strong>
                <p className={ui.muted}>
                  {sc.roles.map((r) => r.title).join(' vs ')} · {formatDate(sc.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </CareerShell>
  );
}
