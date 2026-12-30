import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Button } from '../../../design-system/Button';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { getCircle, getFeed, joinCircle, leaveCircle } from '../../../shared/api/connect';
import { ConnectShell } from '../components/ConnectShell';
import { PostCard } from '../components/PostCard';
import { PostComposer } from '../components/PostComposer';
import ui from '../connect.module.css';
import { initialsOf } from '../utils';

export function CircleDetailPage() {
  const { id = '' } = useParams();
  const client = useQueryClient();
  const [tab, setTab] = useState<'discussions' | 'members'>('discussions');

  const circle = useQuery({ queryKey: ['connect', 'circle', id], queryFn: () => getCircle(id) });
  const posts = useQuery({
    queryKey: ['connect', 'circle-posts', id],
    queryFn: () => getFeed({ tab: 'latest', circleId: id, limit: 20 }),
    enabled: Boolean(circle.data),
  });

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['connect', 'circle', id] });
    void client.invalidateQueries({ queryKey: ['connect', 'circle-posts', id] });
    void client.invalidateQueries({ queryKey: ['connect', 'circles'] });
  };

  const join = useMutation({ mutationFn: () => joinCircle(id), onSuccess: refresh });
  const leave = useMutation({ mutationFn: () => leaveCircle(id), onSuccess: refresh });

  return (
    <ConnectShell
      title={circle.data?.name ?? 'U Circle'}
      subtitle={circle.data?.description}
      breadcrumbs={[
        { label: 'U Circles', to: '/connect/circles' },
        { label: circle.data?.name ?? 'Details' },
      ]}
      primaryAction={
        circle.data &&
        (circle.data.myRole ? (
          <Button variant="secondary" onClick={() => leave.mutate()}>
            Leave circle
          </Button>
        ) : (
          <Button onClick={() => join.mutate()}>Join circle</Button>
        ))
      }
    >
      {circle.isError && <Message tone="error" title="Circle not found" />}

      {circle.data && (
        <div className={ui.stack}>
          <div className={ui.tabs} role="tablist" aria-label="Circle tabs">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'discussions'}
              className={`${ui.tab} ${tab === 'discussions' ? ui.tabActive : ''}`}
              onClick={() => setTab('discussions')}
            >
              Discussions
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'members'}
              className={`${ui.tab} ${tab === 'members' ? ui.tabActive : ''}`}
              onClick={() => setTab('members')}
            >
              Members ({circle.data.membersCount})
            </button>
          </div>

          {tab === 'discussions' && (
            <div className={ui.stack}>
              {circle.data.myRole ? (
                <PostComposer circleId={id} onCreated={refresh} />
              ) : (
                <Message tone="info" title="Join this circle to post a discussion" />
              )}
              {posts.data && posts.data.items.length === 0 && (
                <EmptyState
                  title="No discussions yet"
                  description="Start the first conversation in this circle."
                />
              )}
              {posts.data?.items.map((post) => (
                <PostCard key={post.id} post={post} onChanged={refresh} />
              ))}
            </div>
          )}

          {tab === 'members' && (
            <div className={ui.stack}>
              {circle.data.members.map((member) => (
                <div key={member.id} className={ui.personRow}>
                  <Link to={`/people/${member.id}`} className={ui.personInfo}>
                    <span className={ui.avatar} aria-hidden="true">
                      {initialsOf(member.displayName)}
                    </span>
                    <div className={ui.personCopy}>
                      <strong>{member.displayName}</strong>
                      <span>{member.headline ?? 'Member'}</span>
                    </div>
                  </Link>
                  <span
                    className={`${ui.pill} ${member.memberRole !== 'MEMBER' ? ui.pillTeal : ''}`}
                  >
                    {member.memberRole}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </ConnectShell>
  );
}
