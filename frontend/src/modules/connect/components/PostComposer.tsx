import { useMutation, useQuery } from '@tanstack/react-query';
import { HelpCircle, Link2, PenLine, Rocket } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import { createPost, getUserProjects, type PostType } from '../../../shared/api/connect';
import { useAccount } from '../../identity';
import styles from './PostComposer.module.css';

const TYPES: { id: PostType; label: string; icon: typeof PenLine; placeholder: string }[] = [
  {
    id: 'UPDATE',
    label: 'Update',
    icon: PenLine,
    placeholder: 'Share an insight, milestone, or question with the community…',
  },
  {
    id: 'HELP_REQUEST',
    label: 'U Help',
    icon: HelpCircle,
    placeholder: 'Describe what you are stuck on and what you have tried so far…',
  },
  {
    id: 'BUILD_UPDATE',
    label: 'Build update',
    icon: Rocket,
    placeholder: 'What progress did you make today? Share wins, blockers, or lessons…',
  },
  {
    id: 'RESOURCE_SHARE',
    label: 'Link / Video',
    icon: Link2,
    placeholder: 'Add a short note explaining why this link or YouTube video helps…',
  },
];

export function PostComposer({
  circleId,
  initialTitle = '',
  initialUrl = '',
  onCreated,
}: {
  circleId?: string;
  initialTitle?: string;
  initialUrl?: string;
  onCreated: () => void;
}) {
  const account = useAccount();
  const hasShare = Boolean(initialTitle || initialUrl);
  const [postType, setPostType] = useState<PostType>(hasShare ? 'RESOURCE_SHARE' : 'UPDATE');
  const [body, setBody] = useState(
    initialTitle ? `Check out this resource from U Learn: ${initialTitle}` : '',
  );
  const [linkUrl, setLinkUrl] = useState(initialUrl);
  const [linkTitle, setLinkTitle] = useState(initialTitle);
  const [projectId, setProjectId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const projects = useQuery({
    queryKey: ['connect', 'projects', account.id],
    queryFn: () => getUserProjects(account.id),
    enabled: postType === 'BUILD_UPDATE',
  });

  const publish = useMutation({
    mutationFn: () =>
      createPost({
        postType,
        body: body.trim(),
        linkUrl: linkUrl.trim() || null,
        linkTitle: linkTitle.trim() || null,
        projectId: postType === 'BUILD_UPDATE' && projectId ? projectId : null,
        circleId: circleId ?? null,
      }),
    onSuccess: () => {
      setBody('');
      setLinkUrl('');
      setLinkTitle('');
      setProjectId('');
      setError(null);
      onCreated();
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Could not publish post.'),
  });

  const active = TYPES.find((t) => t.id === postType)!;

  return (
    <form
      className={styles.composer}
      onSubmit={(e) => {
        e.preventDefault();
        if (!body.trim()) {
          setError('Write something before posting.');
          return;
        }
        if (linkUrl.trim() && !linkUrl.trim().startsWith('https://')) {
          setError('External links must start with https://.');
          return;
        }
        setError(null);
        publish.mutate();
      }}
    >
      {!circleId && (
        <div className={styles.typeTabs} role="tablist" aria-label="Post type">
          {TYPES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={postType === id}
              className={`${styles.typeTab} ${postType === id ? styles.activeTab : ''}`}
              onClick={() => {
                setPostType(id);
                setError(null);
              }}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}

      <label htmlFor={circleId ? 'circle-post-body' : 'feed-post-body'} className={styles.srOnly}>
        Post content
      </label>
      <textarea
        id={circleId ? 'circle-post-body' : 'feed-post-body'}
        className={styles.textarea}
        rows={3}
        maxLength={2500}
        placeholder={circleId ? 'Start a discussion in this circle…' : active.placeholder}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />

      {postType === 'BUILD_UPDATE' && projects.data && projects.data.items.length > 0 && (
        <label className={styles.rowField}>
          <span>Attach to project (optional)</span>
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Standalone progress update</option>
            {projects.data.items.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
      )}

      {(postType === 'RESOURCE_SHARE' || linkUrl.length > 0) && (
        <div className={styles.linkInputs}>
          <input
            type="url"
            placeholder="https://… (article, GitHub, or YouTube link)"
            aria-label="External link URL"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
          />
          <input
            type="text"
            placeholder="Short link title (optional)"
            aria-label="Link title"
            maxLength={140}
            value={linkTitle}
            onChange={(e) => setLinkTitle(e.target.value)}
          />
        </div>
      )}

      {error && <Message tone="error" title={error} />}

      <div className={styles.footer}>
        <span className={styles.audience}>
          {circleId
            ? 'Visible to circle members & signed-in users.'
            : 'Everyone signed in to the platform can see this post.'}
        </span>
        <Button type="submit" busy={publish.isPending}>
          {publish.isPending ? 'Posting…' : postType === 'HELP_REQUEST' ? 'Ask U Help' : 'Post'}
        </Button>
      </div>
    </form>
  );
}
