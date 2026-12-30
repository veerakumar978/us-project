import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import {
  formatMoney,
  freelanceApi,
  STAGE_LABELS,
  STAGE_ORDER,
} from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import { ChatPreviewLink, PaymentStatusBadge, QuickHireModal } from '../components/SharedPieces';
import styles from '../freelance.module.css';

export function EngagementDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const detail = useQuery({
    queryKey: ['freelance', 'engagement', id],
    queryFn: () => freelanceApi.engagement(id),
    enabled: Boolean(id),
  });

  const [dTitle, setDTitle] = useState('');
  const [dNotes, setDNotes] = useState('');
  const [dUrl, setDUrl] = useState('');
  const [overallRating, setOverallRating] = useState('5');
  const [comment, setComment] = useState('');
  const [rehireOpen, setRehireOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submitDeliverable(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await freelanceApi.submitDeliverable(id, {
        title: dTitle.trim(),
        notes: dNotes.trim(),
        externalUrl: dUrl.trim() || null,
      });
      setDTitle('');
      setDNotes('');
      setDUrl('');
      setNotice('Deliverable submitted for client review.');
      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit deliverable.');
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const r = Number(overallRating);
    try {
      await freelanceApi.createReview(id, {
        commRating: r,
        qualityRating: r,
        deliveryRating: r,
        profRating: r,
        overallRating: r,
        comment: comment.trim() || undefined,
      });
      setComment('');
      setNotice('Review submitted. Thank you!');
      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit review.');
    }
  }

  const stageIdx = detail.data ? STAGE_ORDER.indexOf(detail.data.stage) : 0;

  return (
    <FreelanceShell
      title={detail.data?.title ?? 'U Progress Workspace'}
      subtitle="Shared stage tracker, deliverable review history, and honest simulated payment status."
      breadcrumbs={[
        { label: 'U Freelancing', to: '/freelancing' },
        { label: 'Engagements', to: '/freelancing/engagements' },
        { label: detail.data?.title ?? 'Workspace' },
      ]}
    >
      {detail.isError && <Message tone="error" title="Engagement not found or access restricted" />}
      {notice && <Message tone="success" title={notice} />}
      {error && <Message tone="error" title={error} />}

      {detail.data && (
        <div className={styles.stack}>
          <section className={styles.card}>
            <div className={styles.between}>
              <div className={styles.row}>
                <PaymentStatusBadge payment={detail.data.payment} />
                <ChatPreviewLink chat={detail.data.chat} />
              </div>
              <strong>{formatMoney(detail.data.agreedAmountCents, detail.data.currency)}</strong>
            </div>

            <div className={styles.stepper} aria-label="U Progress stages">
              {STAGE_ORDER.map((st, idx) => (
                <span
                  key={st}
                  className={`${styles.stepItem} ${
                    idx < stageIdx ? styles.stepDone : idx === stageIdx ? styles.stepCurrent : ''
                  }`}
                >
                  {STAGE_LABELS[st]}
                </span>
              ))}
            </div>

            <p>{detail.data.scope}</p>
            <p className={styles.muted}>
              Client: {detail.data.client?.displayName ?? '—'} · Freelancer:{' '}
              {detail.data.freelancer?.displayName ?? '—'}
              {detail.data.dueDate ? ` · Due ${detail.data.dueDate}` : ''}
            </p>

            {detail.data.isClient && (
              <div className={styles.row}>
                {detail.data.stage !== 'COMPLETED' && (
                  <Button
                    onClick={async () => {
                      await freelanceApi.changeEngagementStage(id, 'COMPLETED');
                      setNotice('Engagement marked completed.');
                      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
                    }}
                  >
                    Mark completed
                  </Button>
                )}
                {detail.data.stage === 'COMPLETED' && detail.data.freelancer && (
                  <Button variant="secondary" onClick={() => setRehireOpen(true)}>
                    <RefreshCw size={14} aria-hidden="true" /> U Rehire{' '}
                    {detail.data.freelancer.displayName}
                  </Button>
                )}
              </div>
            )}
          </section>

          {!detail.data.isClient && detail.data.stage !== 'COMPLETED' && (
            <section className={styles.card}>
              <h2>Submit deliverable</h2>
              <form onSubmit={submitDeliverable} className={styles.form}>
                <label className={styles.field}>
                  <span className={styles.label}>Title</span>
                  <input
                    className={styles.input}
                    value={dTitle}
                    onChange={(e) => setDTitle(e.target.value)}
                    placeholder="e.g. Final design handoff v1"
                    required
                  />
                </label>
                <label className={styles.field}>
                  <span className={styles.label}>Delivery notes</span>
                  <textarea
                    className={styles.textarea}
                    value={dNotes}
                    onChange={(e) => setDNotes(e.target.value)}
                  />
                </label>
                <label className={styles.field}>
                  <span className={styles.label}>External https:// URL (optional)</span>
                  <input
                    className={styles.input}
                    value={dUrl}
                    onChange={(e) => setDUrl(e.target.value)}
                    placeholder="https://example.com/deliverable"
                  />
                </label>
                <div>
                  <Button type="submit">Submit for client review</Button>
                </div>
              </form>
            </section>
          )}

          <section className={styles.stack}>
            <h2>Deliverables ({detail.data.deliverables.length})</h2>
            {detail.data.deliverables.length === 0 ? (
              <p className={styles.muted}>No deliverables submitted yet.</p>
            ) : (
              detail.data.deliverables.map((d) => (
                <article key={d.id} className={styles.card}>
                  <div className={styles.between}>
                    <strong>{d.title}</strong>
                    <span className={`${styles.pill} ${styles.pillTeal}`}>{d.status}</span>
                  </div>
                  {d.notes && <p>{d.notes}</p>}
                  {d.externalUrl && (
                    <a
                      href={d.externalUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className={styles.sectionLink}
                    >
                      Open deliverable link <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  )}
                  {d.reviewerNote && (
                    <p className={styles.muted}>Reviewer note: {d.reviewerNote}</p>
                  )}
                  {detail.data!.isClient && d.status === 'SUBMITTED' && (
                    <div className={styles.row}>
                      <Button
                        onClick={async () => {
                          await freelanceApi.reviewDeliverable(d.id, {
                            status: 'APPROVED',
                            reviewerNote: 'Approved for completion.',
                          });
                          void queryClient.invalidateQueries({ queryKey: ['freelance'] });
                        }}
                      >
                        Approve delivery
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={async () => {
                          await freelanceApi.reviewDeliverable(d.id, {
                            status: 'REVISION_REQUESTED',
                            reviewerNote: 'Please revise and resubmit.',
                          });
                          void queryClient.invalidateQueries({ queryKey: ['freelance'] });
                        }}
                      >
                        Request revision
                      </Button>
                    </div>
                  )}
                </article>
              ))
            )}
          </section>

          {(detail.data.stage === 'APPROVED' || detail.data.stage === 'COMPLETED') &&
            !detail.data.hasReviewed && (
              <section className={styles.card}>
                <h2>Leave a review</h2>
                <form onSubmit={submitReview} className={styles.form}>
                  <label className={styles.field}>
                    <span className={styles.label}>Overall rating (1–5)</span>
                    <select
                      className={styles.select}
                      value={overallRating}
                      onChange={(e) => setOverallRating(e.target.value)}
                    >
                      <option value="5">5 — Excellent</option>
                      <option value="4">4 — Strong</option>
                      <option value="3">3 — Good</option>
                      <option value="2">2 — Needs work</option>
                      <option value="1">1 — Poor</option>
                    </select>
                  </label>
                  <label className={styles.field}>
                    <span className={styles.label}>Review comment</span>
                    <textarea
                      className={styles.textarea}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share honest feedback on communication, quality, and delivery…"
                    />
                  </label>
                  <div>
                    <Button type="submit">Submit review</Button>
                  </div>
                </form>
              </section>
            )}

          {rehireOpen && detail.data.freelancer && (
            <QuickHireModal
              title={`U Rehire ${detail.data.freelancer.displayName}`}
              defaultPriceCents={detail.data.agreedAmountCents}
              defaultDays={7}
              defaultCurrency={detail.data.currency}
              onClose={() => setRehireOpen(false)}
              onSubmit={async (payload) => {
                await freelanceApi.createHiringRequest({
                  freelancerId: detail.data.freelancer!.id,
                  sourceEngagementId: detail.data.id,
                  ...payload,
                });
                setNotice(
                  'Rehire request sent with fresh terms! Nothing was copied automatically.',
                );
                navigate('/freelancing/requests');
              }}
            />
          )}
        </div>
      )}
    </FreelanceShell>
  );
}
