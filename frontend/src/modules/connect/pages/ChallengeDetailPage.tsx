import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, CheckCircle2, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import {
  addChallengeFeedback,
  deleteSavedItem,
  getChallenge,
  joinChallenge,
  saveItem,
  submitChallenge,
} from '../../../shared/api/connect';
import { ConnectShell } from '../components/ConnectShell';
import ui from '../connect.module.css';
import { DIFFICULTY_LABELS, relativeTime } from '../utils';

export function ChallengeDetailPage() {
  const { id = '' } = useParams();
  const client = useQueryClient();
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});

  const detail = useQuery({
    queryKey: ['connect', 'challenge', id],
    queryFn: () => getChallenge(id),
  });

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['connect', 'challenge', id] });
    void client.invalidateQueries({ queryKey: ['connect', 'challenges'] });
    void client.invalidateQueries({ queryKey: ['connect', 'saved'] });
  };

  const join = useMutation({ mutationFn: () => joinChallenge(id), onSuccess: refresh });
  const save = useMutation({
    mutationFn: async () => {
      if (detail.data?.savedItemId) await deleteSavedItem(detail.data.savedItemId);
      else {
        await saveItem({
          itemType: 'CHALLENGE',
          targetId: id,
          title: detail.data?.title ?? 'Challenge',
        });
      }
    },
    onSuccess: refresh,
  });
  const submit = useMutation({
    mutationFn: () =>
      submitChallenge(id, { submissionUrl: url.trim(), description: description.trim() }),
    onSuccess: () => {
      setUrl('');
      setDescription('');
      setErr(null);
      refresh();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : 'Could not save submission.'),
  });
  const sendFeedback = useMutation({
    mutationFn: ({ subId, body }: { subId: string; body: string }) =>
      addChallengeFeedback(subId, body),
    onSuccess: (_, vars) => {
      setFeedbackMap((prev) => ({ ...prev, [vars.subId]: '' }));
      refresh();
    },
  });

  return (
    <ConnectShell
      title={detail.data?.title ?? 'Challenge'}
      breadcrumbs={[
        { label: 'Challenges', to: '/connect/challenges' },
        { label: detail.data?.title ?? 'Details' },
      ]}
      primaryAction={
        detail.data && (
          <div className={ui.row}>
            <Button variant="secondary" onClick={() => save.mutate()}>
              <Bookmark
                size={15}
                fill={detail.data.savedItemId ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              {detail.data.savedItemId ? 'Saved' : 'Save'}
            </Button>
            {!detail.data.myStatus && (
              <Button busy={join.isPending} onClick={() => join.mutate()}>
                Start challenge
              </Button>
            )}
          </div>
        )
      }
    >
      {detail.isError && <Message tone="error" title="Challenge not found" />}

      {detail.data && (
        <div className={ui.stack}>
          <section className={ui.card}>
            <div className={ui.row}>
              <span className={`${ui.pill} ${ui.pillTeal}`}>
                {detail.data.category} · {DIFFICULTY_LABELS[detail.data.difficulty]}
              </span>
              {detail.data.myStatus === 'COMPLETED' && (
                <span className={`${ui.pill} ${ui.pillSuccess}`}>
                  <CheckCircle2 size={13} aria-hidden="true" /> Completed
                </span>
              )}
              {detail.data.myStatus === 'IN_PROGRESS' && (
                <span className={`${ui.pill} ${ui.pillWarn}`}>In progress</span>
              )}
            </div>
            <p>{detail.data.description}</p>
            <div>
              <h2>Instructions</h2>
              <p className={ui.muted}>{detail.data.instructions}</p>
            </div>
          </section>

          <form
            className={ui.formPanel}
            onSubmit={(e) => {
              e.preventDefault();
              if (!url.trim().startsWith('https://') || !description.trim()) {
                setErr('Provide a valid https:// submission URL and a short description.');
                return;
              }
              submit.mutate();
            }}
          >
            <h2>Submit your solution</h2>
            <p className={ui.muted}>
              Submitting records your link in the challenge history and marks it Completed on your
              profile. External links are not automatically verified.
            </p>
            <div className={ui.formGrid}>
              <label>
                Project or GitHub URL (https://)
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://github.com/..."
                />
              </label>
              <label>
                What did you build?
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={1200}
                />
              </label>
            </div>
            {err && <Message tone="error" title={err} />}
            <div>
              <Button type="submit" busy={submit.isPending}>
                Submit solution
              </Button>
            </div>
          </form>

          <section className={ui.card}>
            <h2>Submissions ({detail.data.submissions.length})</h2>
            {detail.data.submissions.length === 0 && (
              <p className={ui.muted}>No submissions yet. Be the first to share your work!</p>
            )}
            {detail.data.submissions.map((sub) => (
              <div key={sub.id} className={ui.formPanel}>
                <div className={ui.between}>
                  <strong>{sub.author?.displayName ?? 'Member'}</strong>
                  <span className={ui.muted}>{relativeTime(sub.createdAt)}</span>
                </div>
                <p>{sub.description}</p>
                <a
                  href={sub.submissionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={ui.linkBtn}
                >
                  Open submission <ExternalLink size={13} aria-hidden="true" />
                </a>
                {sub.feedback.map((fb) => (
                  <div key={fb.id} className={ui.muted}>
                    <strong>{fb.author?.displayName ?? 'Member'}:</strong> {fb.body}
                  </div>
                ))}
                <form
                  className={ui.searchBar}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = (feedbackMap[sub.id] ?? '').trim();
                    if (!text) return;
                    sendFeedback.mutate({ subId: sub.id, body: text });
                  }}
                >
                  <input
                    className={ui.searchInput}
                    aria-label="Add feedback"
                    placeholder="Leave constructive feedback…"
                    value={feedbackMap[sub.id] ?? ''}
                    onChange={(e) =>
                      setFeedbackMap((prev) => ({ ...prev, [sub.id]: e.target.value }))
                    }
                  />
                  <Button type="submit" variant="secondary" busy={sendFeedback.isPending}>
                    Reply
                  </Button>
                </form>
              </div>
            ))}
          </section>
        </div>
      )}
    </ConnectShell>
  );
}
