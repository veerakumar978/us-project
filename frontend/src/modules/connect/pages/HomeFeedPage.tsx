import { useQuery, useQueryClient } from '@tanstack/react-query';
import { HelpCircle, Sparkles, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { Skeleton } from '../../../design-system/Skeleton';
import { getChallenges, getFeed, searchPeople } from '../../../shared/api/connect';
import { ConnectShell } from '../components/ConnectShell';
import { PostCard } from '../components/PostCard';
import { PostComposer } from '../components/PostComposer';
import ui from '../connect.module.css';

type FeedTab = 'for-you' | 'following' | 'latest' | 'u-help';

export function HomeFeedPage() {
  const client = useQueryClient();
  const [searchParams] = useSearchParams();
  const shareTitle = searchParams.get('shareTitle') ?? '';
  const shareUrl = searchParams.get('shareUrl') ?? '';
  const [tab, setTab] = useState<FeedTab>('for-you');

  const queryParams =
    tab === 'u-help'
      ? { tab: 'latest' as const, type: 'HELP_REQUEST' as const, limit: 20 }
      : { tab, limit: 20 };

  const feed = useQuery({
    queryKey: ['connect', 'feed', tab],
    queryFn: () => getFeed(queryParams),
  });

  const openHelp = useQuery({
    queryKey: ['connect', 'open-help'],
    queryFn: () => getFeed({ tab: 'latest', type: 'HELP_REQUEST', helpStatus: 'OPEN', limit: 3 }),
  });

  const challenges = useQuery({
    queryKey: ['connect', 'challenges', 'aside'],
    queryFn: () => getChallenges({}),
  });

  const suggested = useQuery({
    queryKey: ['connect', 'people', 'aside'],
    queryFn: () => searchPeople({ page: 1 }),
  });

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['connect', 'feed'] });
    void client.invalidateQueries({ queryKey: ['connect', 'open-help'] });
  };

  const aside = (
    <>
      <section className={ui.asideCard}>
        <h2 className={ui.row}>
          <HelpCircle size={16} aria-hidden="true" /> Open U Help
        </h2>
        {openHelp.data && openHelp.data.items.length > 0 ? (
          <ul className={ui.asideList}>
            {openHelp.data.items.map((item) => (
              <li key={item.id}>
                <Link to={`/connect/posts/${item.id}`} className={ui.asideItem}>
                  <strong>
                    {item.body.slice(0, 74)}
                    {item.body.length > 74 ? '…' : ''}
                  </strong>
                  <span className={ui.muted}>{item.author.displayName}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={ui.muted}>No open questions right now.</p>
        )}
      </section>

      <section className={ui.asideCard}>
        <h2 className={ui.row}>
          <Trophy size={16} aria-hidden="true" /> Practice challenges
        </h2>
        {challenges.data && challenges.data.items.length > 0 ? (
          <ul className={ui.asideList}>
            {challenges.data.items.slice(0, 2).map((ch) => (
              <li key={ch.id}>
                <Link to={`/connect/challenges/${ch.id}`} className={ui.asideItem}>
                  <strong>{ch.title}</strong>
                  <span className={ui.muted}>
                    {ch.category} · {ch.difficulty}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={ui.muted}>Explore practical challenges anytime.</p>
        )}
        <Link to="/connect/challenges" className={ui.linkBtn}>
          View challenges
        </Link>
      </section>

      <section className={ui.asideCard}>
        <h2 className={ui.row}>
          <Users size={16} aria-hidden="true" /> People to discover
        </h2>
        {suggested.data && suggested.data.items.length > 0 ? (
          <ul className={ui.asideList}>
            {suggested.data.items.slice(0, 3).map((person) => (
              <li key={person.id}>
                <Link to={`/people/${person.id}`} className={ui.asideItem}>
                  <strong>{person.displayName}</strong>
                  <span className={ui.muted}>{person.headline ?? 'Member'}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={ui.muted}>Find collaborators in My Network.</p>
        )}
        <Link to="/connect/network" className={ui.linkBtn}>
          Open My Network
        </Link>
      </section>
    </>
  );

  return (
    <ConnectShell
      title="Home Feed"
      subtitle="Share updates, ask for help, and build in public."
      aside={aside}
    >
      <PostComposer
        key={`${shareTitle}|${shareUrl}`}
        initialTitle={shareTitle}
        initialUrl={shareUrl}
        onCreated={refresh}
      />

      <div className={ui.tabs} role="tablist" aria-label="Feed filter">
        {(
          [
            ['for-you', 'For You'],
            ['following', 'Following'],
            ['latest', 'Latest'],
            ['u-help', 'U Help'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`${ui.tab} ${tab === id ? ui.tabActive : ''}`}
            onClick={() => setTab(id)}
          >
            {id === 'for-you' && <Sparkles size={14} aria-hidden="true" />}
            {label}
          </button>
        ))}
      </div>

      {feed.isPending && (
        <div className={ui.stack}>
          <div className={ui.card}>
            <Skeleton width="45%" height="1.1rem" />
            <Skeleton height="3.2rem" />
          </div>
          <div className={ui.card}>
            <Skeleton width="35%" height="1.1rem" />
            <Skeleton height="3.2rem" />
          </div>
        </div>
      )}

      {feed.isError && <Message tone="error" title="Could not load feed" />}

      {feed.data && feed.data.items.length === 0 && (
        <EmptyState
          title={
            tab === 'following'
              ? 'No posts from people you follow yet'
              : tab === 'u-help'
                ? 'No U Help questions yet'
                : 'No posts yet'
          }
          description={
            tab === 'following'
              ? 'Follow authors from the feed or discover people in My Network.'
              : 'Share the first update above to get the conversation going.'
          }
          action={
            <Link to="/connect/network" className={ui.linkBtn}>
              Discover people
            </Link>
          }
        />
      )}

      {feed.data && feed.data.items.length > 0 && (
        <div className={ui.stack}>
          {feed.data.items.map((post) => (
            <PostCard key={post.id} post={post} onChanged={refresh} />
          ))}
        </div>
      )}
    </ConnectShell>
  );
}
