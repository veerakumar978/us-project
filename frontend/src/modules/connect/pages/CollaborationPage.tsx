import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../../design-system/Button';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { createCollaboration, getCollaborations } from '../../../shared/api/connect';
import { getSkills } from '../../../shared/api/identity';
import { ConnectShell } from '../components/ConnectShell';
import ui from '../connect.module.css';

export function CollaborationPage() {
  const client = useQueryClient();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [skillId, setSkillId] = useState<number | undefined>(undefined);
  const [creating, setCreating] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [newCategory, setNewCategory] = useState('Engineering');
  const [availabilityNote, setAvailabilityNote] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<number[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const skills = useQuery({ queryKey: ['reference', 'skills'], queryFn: () => getSkills() });
  const collabs = useQuery({
    queryKey: ['connect', 'collaborations', q, category, skillId],
    queryFn: () =>
      getCollaborations({
        q: q || undefined,
        category: category || undefined,
        skillId,
      }),
  });

  const create = useMutation({
    mutationFn: () =>
      createCollaboration({
        title: title.trim(),
        description: description.trim(),
        category: newCategory,
        availabilityNote: availabilityNote.trim(),
        skillIds: selectedSkills,
      }),
    onSuccess: () => {
      setTitle('');
      setDescription('');
      setAvailabilityNote('');
      setSelectedSkills([]);
      setErr(null);
      setCreating(false);
      void client.invalidateQueries({ queryKey: ['connect', 'collaborations'] });
    },
    onError: (e) => setErr(e instanceof Error ? e.message : 'Could not create opportunity.'),
  });

  return (
    <ConnectShell
      title="Collaboration"
      subtitle="Find teammates and co-builders for shared learning or community projects."
      primaryAction={
        <Button onClick={() => setCreating((v) => !v)}>
          <Plus size={16} aria-hidden="true" />
          New collaboration
        </Button>
      }
    >
      <Message tone="info" title="Different from U Freelancing">
        <p>
          Collaboration is for finding peers and forming connections. Formal client projects,
          proposals, milestones, and simulated payments live in{' '}
          <Link to="/freelancing">U Freelancing</Link>.
        </p>
      </Message>

      {creating && (
        <form
          className={ui.formPanel}
          onSubmit={(e) => {
            e.preventDefault();
            if (title.trim().length < 3 || !description.trim() || !availabilityNote.trim()) {
              setErr('Complete title, description, and expected availability.');
              return;
            }
            create.mutate();
          }}
        >
          <h2>Create a collaboration request</h2>
          <div className={ui.formGrid}>
            <label>
              Title
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
            </label>
            <label>
              Category
              <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                <option value="Engineering">Engineering</option>
                <option value="Design">Design</option>
                <option value="Education">Education</option>
                <option value="Marketing">Marketing</option>
                <option value="Operations">Operations</option>
              </select>
            </label>
            <label>
              Description
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={2000}
              />
            </label>
            <label>
              Availability expected
              <input
                placeholder="e.g., 4 hrs/week, weekends, async"
                value={availabilityNote}
                onChange={(e) => setAvailabilityNote(e.target.value)}
                maxLength={120}
              />
            </label>
          </div>
          {skills.data && (
            <div>
              <p className={ui.muted}>Needed skills (select up to 5):</p>
              <div className={ui.row}>
                {skills.data.slice(0, 14).map((s) => {
                  const active = selectedSkills.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`${ui.pill} ${active ? ui.pillTeal : ''}`}
                      style={{ border: '1px solid rgba(18,35,61,0.14)', cursor: 'pointer' }}
                      onClick={() =>
                        setSelectedSkills((prev) =>
                          active
                            ? prev.filter((x) => x !== s.id)
                            : prev.length < 5
                              ? [...prev, s.id]
                              : prev,
                        )
                      }
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {err && <Message tone="error" title={err} />}
          <div className={ui.row}>
            <Button type="submit" busy={create.isPending}>
              Publish request
            </Button>
            <Button variant="secondary" onClick={() => setCreating(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className={ui.searchBar}>
        <input
          type="search"
          className={ui.searchInput}
          placeholder="Search collaborations…"
          aria-label="Search collaborations"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className={ui.searchSelect}
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All categories</option>
          <option value="Engineering">Engineering</option>
          <option value="Design">Design</option>
          <option value="Education">Education</option>
          <option value="Marketing">Marketing</option>
        </select>
        <select
          className={ui.searchSelect}
          aria-label="Filter by skill"
          value={skillId ?? ''}
          onChange={(e) => setSkillId(e.target.value ? Number(e.target.value) : undefined)}
        >
          <option value="">All skills</option>
          {skills.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {collabs.data && collabs.data.items.length === 0 && (
        <EmptyState
          title="No collaboration requests match"
          description="Try clearing filters or start your own collaboration above."
        />
      )}

      <div className={ui.grid}>
        {collabs.data?.items.map((item) => (
          <article key={item.id} className={ui.card}>
            <div className={ui.cardHead}>
              <span className={`${ui.pill} ${ui.pillTeal}`}>{item.category}</span>
              <span className={`${ui.pill} ${item.status === 'OPEN' ? ui.pillSuccess : ''}`}>
                {item.status === 'OPEN' ? 'Open' : 'Closed'}
              </span>
            </div>
            <Link to={`/connect/collaboration/${item.id}`} className={ui.cardTitle}>
              {item.title}
            </Link>
            <p className={ui.muted}>{item.description}</p>
            <div className={ui.row}>
              {item.skills.map((s) => (
                <span key={s.id} className={ui.pill}>
                  {s.name}
                </span>
              ))}
            </div>
            <div className={ui.between}>
              <span className={ui.muted}>{item.availabilityNote}</span>
              <Link to={`/connect/collaboration/${item.id}`} className={ui.linkBtn}>
                {item.isOwner ? 'Manage' : item.myInterestStatus ? item.myInterestStatus : 'View'}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </ConnectShell>
  );
}
