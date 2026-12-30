import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleDot, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '../../../design-system/EmptyState';
import { getCircles, joinCircle, leaveCircle } from '../../../shared/api/connect';
import { ConnectShell } from '../components/ConnectShell';
import ui from '../connect.module.css';

export function CirclesPage() {
  const client = useQueryClient();
  const [q, setQ] = useState('');
  const circles = useQuery({
    queryKey: ['connect', 'circles', q],
    queryFn: () => getCircles(q || undefined),
  });

  const refresh = () => void client.invalidateQueries({ queryKey: ['connect', 'circles'] });
  const join = useMutation({ mutationFn: joinCircle, onSuccess: refresh });
  const leave = useMutation({ mutationFn: leaveCircle, onSuccess: refresh });

  return (
    <ConnectShell
      title="U Circles"
      subtitle="Focused professional communities for shared discussions and growth."
    >
      <div className={ui.searchBar}>
        <input
          type="search"
          className={ui.searchInput}
          placeholder="Search circles…"
          aria-label="Search circles"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {circles.data && circles.data.items.length === 0 && (
        <EmptyState title="No circles match" description="Try another keyword." />
      )}

      <div className={ui.grid}>
        {circles.data?.items.map((circle) => (
          <article key={circle.id} className={ui.card}>
            <div className={ui.cardHead}>
              <span className={`${ui.pill} ${ui.pillTeal}`}>
                <CircleDot size={13} aria-hidden="true" /> {circle.category}
              </span>
              {circle.myRole && <span className={`${ui.pill} ${ui.pillSuccess}`}>Joined</span>}
            </div>
            <Link to={`/connect/circles/${circle.id}`} className={ui.cardTitle}>
              {circle.name}
            </Link>
            <p className={ui.muted}>{circle.description}</p>
            <div className={ui.between}>
              <span className={`${ui.row} ${ui.muted}`}>
                <Users size={14} aria-hidden="true" /> {circle.membersCount} members ·{' '}
                {circle.postsCount} posts
              </span>
              {circle.myRole ? (
                <button
                  type="button"
                  className={ui.dangerBtn}
                  onClick={() => leave.mutate(circle.id)}
                >
                  Leave
                </button>
              ) : (
                <button type="button" className={ui.linkBtn} onClick={() => join.mutate(circle.id)}>
                  Join
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </ConnectShell>
  );
}
