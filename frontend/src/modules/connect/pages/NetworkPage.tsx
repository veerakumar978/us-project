import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserCheck, UserMinus, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { EmptyState } from '../../../design-system/EmptyState';
import {
  followUser,
  getConnections,
  getFollowing,
  getRequests,
  type NetworkPerson,
  removeConnection,
  respondConnectionRequest,
  searchPeople,
  sendConnectionRequest,
  unfollowUser,
} from '../../../shared/api/connect';
import { getSkills } from '../../../shared/api/identity';
import { ConnectShell } from '../components/ConnectShell';
import ui from '../connect.module.css';
import { initialsOf } from '../utils';

type NetTab = 'discover' | 'connections' | 'requests' | 'following';

export function NetworkPage() {
  const [params, setParams] = useSearchParams();
  const initial = (params.get('tab') as NetTab | null) ?? 'connections';
  const [tab, setTab] = useState<NetTab>(
    ['discover', 'connections', 'requests', 'following'].includes(initial)
      ? initial
      : 'connections',
  );
  const [q, setQ] = useState('');
  const [skillId, setSkillId] = useState<number | undefined>(undefined);
  const client = useQueryClient();

  const skills = useQuery({ queryKey: ['reference', 'skills'], queryFn: () => getSkills() });
  const people = useQuery({
    queryKey: ['connect', 'people', q, skillId],
    queryFn: () => searchPeople({ q: q || undefined, skillId, page: 1 }),
    enabled: tab === 'discover',
  });
  const connections = useQuery({
    queryKey: ['connect', 'connections'],
    queryFn: getConnections,
    enabled: tab === 'connections',
  });
  const received = useQuery({
    queryKey: ['connect', 'requests', 'received'],
    queryFn: () => getRequests('received'),
    enabled: tab === 'requests',
  });
  const sent = useQuery({
    queryKey: ['connect', 'requests', 'sent'],
    queryFn: () => getRequests('sent'),
    enabled: tab === 'requests',
  });
  const following = useQuery({
    queryKey: ['connect', 'following'],
    queryFn: getFollowing,
    enabled: tab === 'following',
  });

  const refreshAll = () => {
    void client.invalidateQueries({ queryKey: ['connect'] });
  };

  const connect = useMutation({ mutationFn: sendConnectionRequest, onSuccess: refreshAll });
  const respond = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACCEPTED' | 'DECLINED' | 'CANCELLED' }) =>
      respondConnectionRequest(id, status),
    onSuccess: refreshAll,
  });
  const disconnect = useMutation({ mutationFn: removeConnection, onSuccess: refreshAll });
  const toggleFollow = useMutation({
    mutationFn: (p: NetworkPerson) => (p.isFollowing ? unfollowUser(p.id) : followUser(p.id)),
    onSuccess: refreshAll,
  });

  const selectTab = (next: NetTab) => {
    setTab(next);
    setParams({ tab: next }, { replace: true });
  };

  const renderPerson = (p: NetworkPerson, showRemove = false) => (
    <div key={p.id} className={ui.personRow}>
      <Link to={`/people/${p.id}`} className={ui.personInfo}>
        <span className={ui.avatar} aria-hidden="true">
          {initialsOf(p.displayName)}
        </span>
        <div className={ui.personCopy}>
          <strong>{p.displayName}</strong>
          <span>
            {p.headline ?? 'Member'}
            {p.mutualConnections > 0 && ` · ${p.mutualConnections} mutual`}
          </span>
        </div>
      </Link>
      <div className={ui.row}>
        <button
          type="button"
          className={ui.linkBtn}
          aria-pressed={p.isFollowing}
          onClick={() => toggleFollow.mutate(p)}
        >
          {p.isFollowing ? (
            <>
              <UserCheck size={14} aria-hidden="true" /> Following
            </>
          ) : (
            'Follow'
          )}
        </button>

        {p.relationship === 'NONE' && (
          <button type="button" className={ui.linkBtn} onClick={() => connect.mutate(p.id)}>
            <UserPlus size={14} aria-hidden="true" /> Connect
          </button>
        )}
        {p.relationship === 'REQUEST_SENT' && p.requestId && (
          <button
            type="button"
            className={ui.linkBtn}
            onClick={() => respond.mutate({ id: p.requestId!, status: 'CANCELLED' })}
          >
            Pending · Cancel
          </button>
        )}
        {p.relationship === 'REQUEST_RECEIVED' && p.requestId && (
          <>
            <button
              type="button"
              className={ui.linkBtn}
              onClick={() => respond.mutate({ id: p.requestId!, status: 'ACCEPTED' })}
            >
              Accept
            </button>
            <button
              type="button"
              className={ui.dangerBtn}
              onClick={() => respond.mutate({ id: p.requestId!, status: 'DECLINED' })}
            >
              Decline
            </button>
          </>
        )}
        {showRemove && p.relationship === 'CONNECTED' && (
          <button type="button" className={ui.dangerBtn} onClick={() => disconnect.mutate(p.id)}>
            <UserMinus size={14} aria-hidden="true" /> Remove
          </button>
        )}
        {!showRemove && p.relationship === 'CONNECTED' && (
          <span className={`${ui.pill} ${ui.pillSuccess}`}>Connected</span>
        )}
      </div>
    </div>
  );

  return (
    <ConnectShell
      title="My Network"
      subtitle="Mutual connections and one-way following are kept separate."
    >
      <div className={ui.tabs} role="tablist" aria-label="Network sections">
        {(
          [
            ['connections', 'Connections'],
            ['requests', 'Requests'],
            ['discover', 'Discover'],
            ['following', 'Following'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`${ui.tab} ${tab === id ? ui.tabActive : ''}`}
            onClick={() => selectTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'discover' && (
        <div className={ui.stack}>
          <div className={ui.searchBar}>
            <input
              type="search"
              className={ui.searchInput}
              placeholder="Search people by name or headline…"
              aria-label="Search people"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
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
          {people.data && people.data.items.length === 0 && (
            <EmptyState
              title="No matching people found"
              description="Try fewer search words or clear the skill filter."
            />
          )}
          {people.data?.items.map((p) => renderPerson(p))}
        </div>
      )}

      {tab === 'connections' && (
        <div className={ui.stack}>
          {connections.data && connections.data.items.length === 0 && (
            <EmptyState
              title="No connections yet"
              description="Explore Discover to send your first connection request."
              action={
                <button type="button" className={ui.linkBtn} onClick={() => selectTab('discover')}>
                  Discover people
                </button>
              }
            />
          )}
          {connections.data?.items.map((p) => renderPerson(p, true))}
        </div>
      )}

      {tab === 'requests' && (
        <div className={ui.stack}>
          <section className={ui.card}>
            <h2>Received requests</h2>
            {received.data && received.data.items.length === 0 && (
              <p className={ui.muted}>No pending requests right now.</p>
            )}
            {received.data?.items.map((req) => (
              <div key={req.id} className={ui.personRow}>
                <Link to={`/people/${req.person.id}`} className={ui.personInfo}>
                  <span className={ui.avatar} aria-hidden="true">
                    {initialsOf(req.person.displayName)}
                  </span>
                  <div className={ui.personCopy}>
                    <strong>{req.person.displayName}</strong>
                    <span>{req.person.headline ?? 'Member'}</span>
                  </div>
                </Link>
                <div className={ui.row}>
                  <button
                    type="button"
                    className={ui.linkBtn}
                    onClick={() => respond.mutate({ id: req.id, status: 'ACCEPTED' })}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    className={ui.dangerBtn}
                    onClick={() => respond.mutate({ id: req.id, status: 'DECLINED' })}
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </section>

          <section className={ui.card}>
            <h2>Sent requests</h2>
            {sent.data && sent.data.items.length === 0 && (
              <p className={ui.muted}>You have no outgoing requests.</p>
            )}
            {sent.data?.items.map((req) => (
              <div key={req.id} className={ui.personRow}>
                <Link to={`/people/${req.person.id}`} className={ui.personInfo}>
                  <span className={ui.avatar} aria-hidden="true">
                    {initialsOf(req.person.displayName)}
                  </span>
                  <div className={ui.personCopy}>
                    <strong>{req.person.displayName}</strong>
                    <span>{req.person.headline ?? 'Member'}</span>
                  </div>
                </Link>
                <button
                  type="button"
                  className={ui.dangerBtn}
                  onClick={() => respond.mutate({ id: req.id, status: 'CANCELLED' })}
                >
                  Cancel
                </button>
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'following' && (
        <div className={ui.stack}>
          {following.data && following.data.items.length === 0 && (
            <EmptyState
              title="You are not following anyone yet"
              description="Following is one-way and shows someone's updates in your Following feed."
              action={
                <button type="button" className={ui.linkBtn} onClick={() => selectTab('discover')}>
                  Find authors
                </button>
              }
            />
          )}
          {following.data?.items.map((p) => renderPerson(p))}
        </div>
      )}
    </ConnectShell>
  );
}
