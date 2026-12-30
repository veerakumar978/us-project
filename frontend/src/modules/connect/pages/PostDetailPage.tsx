import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import {
  addComment,
  deleteComment,
  getComments,
  getPost,
  updatePost,
} from '../../../shared/api/connect';
import { ConnectShell } from '../components/ConnectShell';
import { PostCard } from '../components/PostCard';
import ui from '../connect.module.css';
import { initialsOf, relativeTime } from '../utils';

export function PostDetailPage() {
  const { id = '' } = useParams();
  const client = useQueryClient();
  const [body, setBody] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const post = useQuery({ queryKey: ['connect', 'post', id], queryFn: () => getPost(id) });
  const comments = useQuery({
    queryKey: ['connect', 'comments', id],
    queryFn: () => getComments(id),
    enabled: Boolean(post.data),
  });

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['connect', 'post', id] });
    void client.invalidateQueries({ queryKey: ['connect', 'comments', id] });
    void client.invalidateQueries({ queryKey: ['connect', 'feed'] });
  };

  const add = useMutation({
    mutationFn: () => addComment(id, body.trim()),
    onSuccess: () => {
      setBody('');
      setErr(null);
      refresh();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : 'Could not post comment.'),
  });

  const removeComment = useMutation({
    mutationFn: (commentId: string) => deleteComment(id, commentId),
    onSuccess: refresh,
  });

  const resolve = useMutation({
    mutationFn: (acceptedCommentId?: string) =>
      updatePost(id, {
        helpStatus: post.data?.helpStatus === 'RESOLVED' ? 'OPEN' : 'RESOLVED',
        acceptedCommentId: acceptedCommentId ?? null,
      }),
    onSuccess: refresh,
  });

  return (
    <ConnectShell
      title="Discussion"
      breadcrumbs={[{ label: 'Home Feed', to: '/connect' }, { label: 'Post details' }]}
    >
      {post.isError && (
        <Message tone="error" title="This post is not available">
          <p>
            It may have been deleted. <Link to="/connect">Return to Home Feed</Link>
          </p>
        </Message>
      )}
      {post.isPending && <Message tone="info" title="Loading post…" />}

      {post.data && (
        <div className={ui.stack}>
          <PostCard post={post.data} onChanged={refresh} showFullLink={false} />

          {post.data.postType === 'HELP_REQUEST' && post.data.canEdit && (
            <div className={ui.between}>
              <span className={ui.muted}>
                {post.data.helpStatus === 'RESOLVED'
                  ? 'Marked as resolved for the community.'
                  : 'Got an answer that helped? Mark this request resolved.'}
              </span>
              <Button
                variant={post.data.helpStatus === 'RESOLVED' ? 'secondary' : 'primary'}
                busy={resolve.isPending}
                onClick={() => resolve.mutate(undefined)}
              >
                <CheckCircle2 size={16} aria-hidden="true" />
                {post.data.helpStatus === 'RESOLVED' ? 'Reopen question' : 'Mark as resolved'}
              </Button>
            </div>
          )}

          <section className={ui.card} aria-label="Comments">
            <h2>Comments ({comments.data?.items.length ?? 0})</h2>
            <form
              className={ui.formGrid}
              onSubmit={(e) => {
                e.preventDefault();
                if (!body.trim()) {
                  setErr('Write a comment first.');
                  return;
                }
                add.mutate();
              }}
            >
              <label>
                Add a response
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  maxLength={1200}
                  placeholder="Share feedback, guidance, or a practical resource…"
                />
              </label>
              {err && <Message tone="error" title={err} />}
              <div>
                <Button type="submit" busy={add.isPending}>
                  {add.isPending ? 'Posting…' : 'Add comment'}
                </Button>
              </div>
            </form>

            {comments.data && comments.data.items.length === 0 && (
              <p className={ui.muted}>No responses yet. Start the discussion!</p>
            )}

            {comments.data &&
              comments.data.items.map((comment) => (
                <div key={comment.id} className={ui.personRow}>
                  <Link to={`/people/${comment.author.id}`} className={ui.personInfo}>
                    <span className={ui.avatar} aria-hidden="true">
                      {initialsOf(comment.author.displayName)}
                    </span>
                    <div className={ui.personCopy}>
                      <strong>
                        {comment.author.displayName}{' '}
                        <span className={ui.muted}>· {relativeTime(comment.createdAt)}</span>
                      </strong>
                      <span>{comment.body}</span>
                    </div>
                  </Link>
                  <div className={ui.row}>
                    {post.data.postType === 'HELP_REQUEST' &&
                      post.data.acceptedCommentId === comment.id && (
                        <span className={`${ui.pill} ${ui.pillSuccess}`}>Accepted solution</span>
                      )}
                    {post.data.postType === 'HELP_REQUEST' &&
                      post.data.canEdit &&
                      post.data.acceptedCommentId !== comment.id && (
                        <button
                          type="button"
                          className={ui.linkBtn}
                          onClick={() => resolve.mutate(comment.id)}
                        >
                          Mark helpful
                        </button>
                      )}
                    {comment.canDelete && (
                      <button
                        type="button"
                        className={ui.dangerBtn}
                        aria-label="Delete comment"
                        onClick={() => removeComment.mutate(comment.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </section>
        </div>
      )}
    </ConnectShell>
  );
}
