import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Flag,
  Heart,
  HelpCircle,
  MessageSquare,
  MoreHorizontal,
  Repeat2,
  Rocket,
  Trash2,
  UserCheck,
  UserPlus,
  Video,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  createPost,
  deletePost,
  deleteSavedItem,
  followUser,
  type PostItem,
  reactPost,
  reportContent,
  saveItem,
  unfollowUser,
  unreactPost,
} from '../../../shared/api/connect';
import { initialsOf, POST_TYPE_LABELS, relativeTime, safeDomain } from '../utils';
import styles from './PostCard.module.css';

export function PostCard({
  post,
  onChanged,
  showFullLink = true,
}: {
  post: PostItem;
  onChanged: () => void;
  showFullLink?: boolean;
}) {
  const client = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const react = useMutation({
    mutationFn: () =>
      post.myReaction
        ? unreactPost(post.id)
        : reactPost(post.id, post.postType === 'HELP_REQUEST' ? 'HELPFUL' : 'LIKE'),
    onSuccess: () => onChanged(),
  });

  const save = useMutation({
    mutationFn: async () => {
      if (post.savedItemId) await deleteSavedItem(post.savedItemId);
      else {
        await saveItem({
          itemType: 'POST',
          targetId: post.id,
          title: post.body.slice(0, 90),
          externalUrl: post.linkUrl,
        });
      }
    },
    onSuccess: () => {
      setFeedback(post.savedItemId ? 'Removed from Saved' : 'Saved');
      void client.invalidateQueries({ queryKey: ['connect', 'saved'] });
      onChanged();
    },
  });

  const follow = useMutation({
    mutationFn: () =>
      post.isFollowingAuthor ? unfollowUser(post.author.id) : followUser(post.author.id),
    onSuccess: () => onChanged(),
  });

  const share = useMutation({
    mutationFn: () =>
      createPost({
        postType: 'REPOST',
        body: `Sharing ${post.author.displayName}'s post.`,
        sharedPostId: post.id,
      }),
    onSuccess: () => {
      setFeedback('Shared to your feed');
      onChanged();
    },
  });

  const remove = useMutation({
    mutationFn: () => deletePost(post.id),
    onSuccess: () => onChanged(),
  });

  const report = useMutation({
    mutationFn: () =>
      reportContent({
        targetType: 'POST',
        targetId: post.id,
        reason: 'INAPPROPRIATE',
      }),
    onSuccess: () => {
      setMenuOpen(false);
      setFeedback('Report recorded for review.');
    },
  });

  const badgeIcon =
    post.postType === 'HELP_REQUEST' ? (
      <HelpCircle size={13} aria-hidden="true" />
    ) : post.postType === 'BUILD_UPDATE' ? (
      <Rocket size={13} aria-hidden="true" />
    ) : post.postType === 'REPOST' ? (
      <Repeat2 size={13} aria-hidden="true" />
    ) : null;

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 1, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={styles.card}
    >
      <div className={styles.top}>
        <Link to={`/people/${post.author.id}`} className={styles.author}>
          <span className={styles.avatar} aria-hidden="true">
            {initialsOf(post.author.displayName)}
          </span>
          <div className={styles.authorMeta}>
            <span className={styles.authorName}>{post.author.displayName}</span>
            <span className={styles.authorSub}>
              {post.author.headline ?? 'Member'} · {relativeTime(post.createdAt)}
            </span>
          </div>
        </Link>

        <div className={styles.topRight}>
          {!post.canEdit && (
            <button
              type="button"
              className={styles.followBtn}
              aria-pressed={post.isFollowingAuthor}
              disabled={follow.isPending}
              onClick={() => follow.mutate()}
            >
              {post.isFollowingAuthor ? (
                <>
                  <UserCheck size={14} aria-hidden="true" /> Following
                </>
              ) : (
                <>
                  <UserPlus size={14} aria-hidden="true" /> Follow
                </>
              )}
            </button>
          )}
          <div className={styles.menuWrap}>
            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Post options"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <MoreHorizontal size={17} aria-hidden="true" />
            </button>
            {menuOpen && (
              <div className={styles.menu} role="menu">
                {post.canEdit ? (
                  <button
                    type="button"
                    role="menuitem"
                    className={styles.dangerItem}
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmDelete(true);
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" /> Delete post
                  </button>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={report.isPending}
                    onClick={() => report.mutate()}
                  >
                    <Flag size={14} aria-hidden="true" /> Report post
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category & status tags (minimal, honest) */}
      <div className={styles.tags}>
        <span
          className={`${styles.typeBadge} ${
            post.postType === 'HELP_REQUEST'
              ? post.helpStatus === 'RESOLVED'
                ? styles.resolved
                : styles.help
              : post.postType === 'BUILD_UPDATE'
                ? styles.build
                : ''
          }`}
        >
          {badgeIcon}
          {POST_TYPE_LABELS[post.postType]}
          {post.postType === 'HELP_REQUEST' &&
            ` · ${post.helpStatus === 'RESOLVED' ? 'Resolved' : 'Open'}`}
        </span>
        {post.project && (
          <span className={styles.contextTag}>
            {post.project.title} · {post.project.status}
          </span>
        )}
        {post.circle && (
          <Link to={`/connect/circles/${post.circle.id}`} className={styles.contextTag}>
            {post.circle.name}
          </Link>
        )}
      </div>

      <p className={styles.body}>{post.body}</p>

      {post.sharedPost && (
        <Link to={`/connect/posts/${post.sharedPost.id}`} className={styles.shared}>
          <span className={styles.sharedAuthor}>{post.sharedPost.authorName}</span>
          <p>{post.sharedPost.body}</p>
        </Link>
      )}

      {post.linkUrl && (
        <a
          href={post.linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.linkCard}
        >
          <span className={styles.linkIcon}>
            {post.linkHostType === 'YOUTUBE' ? (
              <Video size={18} aria-hidden="true" />
            ) : (
              <ExternalLink size={18} aria-hidden="true" />
            )}
          </span>
          <div className={styles.linkCopy}>
            <strong>{post.linkTitle || safeDomain(post.linkUrl)}</strong>
            <span>{safeDomain(post.linkUrl)} · External link</span>
          </div>
        </a>
      )}

      {confirmDelete && (
        <div className={styles.confirm} role="group" aria-label="Confirm delete post">
          <span>Delete this post permanently?</span>
          <div className={styles.confirmBtns}>
            <button
              type="button"
              className={styles.dangerConfirm}
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              Delete
            </button>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <p className={styles.feedback} role="status">
          <CheckCircle2 size={14} aria-hidden="true" /> {feedback}
        </p>
      )}

      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.actionBtn} ${post.myReaction ? styles.reacted : ''}`}
          aria-pressed={Boolean(post.myReaction)}
          disabled={react.isPending}
          onClick={() => react.mutate()}
        >
          <Heart size={16} fill={post.myReaction ? 'currentColor' : 'none'} aria-hidden="true" />
          <span>{post.reactionCount}</span>
        </button>

        {showFullLink ? (
          <Link to={`/connect/posts/${post.id}`} className={styles.actionBtn}>
            <MessageSquare size={16} aria-hidden="true" />
            <span>{post.commentCount}</span>
          </Link>
        ) : (
          <span className={styles.actionBtn}>
            <MessageSquare size={16} aria-hidden="true" />
            <span>{post.commentCount}</span>
          </span>
        )}

        <button
          type="button"
          className={styles.actionBtn}
          disabled={share.isPending}
          onClick={() => share.mutate()}
          aria-label="Share post"
        >
          <Repeat2 size={16} aria-hidden="true" />
          <span>Share</span>
        </button>

        <button
          type="button"
          className={`${styles.actionBtn} ${styles.pushEnd} ${post.savedItemId ? styles.reacted : ''}`}
          aria-pressed={Boolean(post.savedItemId)}
          disabled={save.isPending}
          onClick={() => save.mutate()}
          aria-label={post.savedItemId ? 'Remove saved post' : 'Save post'}
        >
          <Bookmark
            size={16}
            fill={post.savedItemId ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          <span>{post.savedItemId ? 'Saved' : 'Save'}</span>
        </button>
      </div>
    </motion.article>
  );
}
