import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '../../../design-system/EmptyState';
import { SimulatedLabel } from '../../../design-system/Tag';
import { getChallenges } from '../../../shared/api/connect';
import { ConnectShell } from '../components/ConnectShell';
import ui from '../connect.module.css';
import { DIFFICULTY_LABELS } from '../utils';

export function ChallengesPage() {
  const [difficulty, setDifficulty] = useState('');
  const [category, setCategory] = useState('');

  const challenges = useQuery({
    queryKey: ['connect', 'challenges', category, difficulty],
    queryFn: () =>
      getChallenges({
        category: category || undefined,
        difficulty: difficulty || undefined,
      }),
  });

  return (
    <ConnectShell
      title="Challenges"
      subtitle="Learn through practical activities and submit real links to build credibility."
    >
      <div className={ui.searchBar}>
        <select
          className={ui.searchSelect}
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All categories</option>
          <option value="Design">Design</option>
          <option value="Engineering">Engineering</option>
          <option value="Operations">Operations</option>
        </select>
        <select
          className={ui.searchSelect}
          aria-label="Filter by difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
        >
          <option value="">All levels</option>
          <option value="BEGINNER">Beginner</option>
          <option value="INTERMEDIATE">Intermediate</option>
          <option value="ADVANCED">Advanced</option>
        </select>
        {(category || difficulty) && (
          <button
            type="button"
            className={ui.linkBtn}
            onClick={() => {
              setCategory('');
              setDifficulty('');
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {challenges.data && challenges.data.items.length === 0 && (
        <EmptyState
          title="No challenges match those filters"
          description="Clear the filters to browse all practical activities."
        />
      )}

      <div className={ui.grid}>
        {challenges.data?.items.map((ch) => (
          <article key={ch.id} className={ui.card}>
            <div className={ui.cardHead}>
              <span className={`${ui.pill} ${ui.pillTeal}`}>
                {ch.category} · {DIFFICULTY_LABELS[ch.difficulty]}
              </span>
              {ch.isDemo && <SimulatedLabel>Demo</SimulatedLabel>}
            </div>
            <Link to={`/connect/challenges/${ch.id}`} className={ui.cardTitle}>
              {ch.title}
            </Link>
            <p className={ui.muted}>{ch.description}</p>
            <div className={ui.between}>
              <span className={`${ui.row} ${ui.muted}`}>
                <Users size={14} aria-hidden="true" /> {ch.participantsCount} joined
              </span>
              {ch.myStatus === 'COMPLETED' ? (
                <span className={`${ui.pill} ${ui.pillSuccess}`}>
                  <CheckCircle2 size={13} aria-hidden="true" /> Completed
                </span>
              ) : ch.myStatus === 'IN_PROGRESS' ? (
                <span className={`${ui.pill} ${ui.pillWarn}`}>In progress</span>
              ) : (
                <Link to={`/connect/challenges/${ch.id}`} className={ui.linkBtn}>
                  <Trophy size={13} aria-hidden="true" /> Open
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </ConnectShell>
  );
}
