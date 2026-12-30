import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Flag } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import { SimulatedLabel } from '../../../design-system/Tag';
import { useAccount } from '../../identity';
import { formatBudget, formatMoney, freelanceApi } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import { ChatPreviewLink } from '../components/SharedPieces';
import styles from '../freelance.module.css';

export function ProjectDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const account = useAccount();
  const queryClient = useQueryClient();

  const detail = useQuery({
    queryKey: ['freelance', 'project', id],
    queryFn: () => freelanceApi.project(id),
    enabled: Boolean(id),
  });
  const proposals = useQuery({
    queryKey: ['freelance', 'project-proposals', id],
    queryFn: () => freelanceApi.projectProposals(id),
    enabled: Boolean(detail.data?.isOwner),
  });

  const [coverMessage, setCoverMessage] = useState('');
  const [price, setPrice] = useState('500');
  const [days, setDays] = useState('7');
  const [questions, setQuestions] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isFreelancer = account.roles.some((r) => r.code === 'FREELANCER');

  async function submitProposal(e: React.FormEvent) {
    e.preventDefault();
    if (!detail.data) return;
    setBusy(true);
    setError(null);
    try {
      await freelanceApi.submitProposal(detail.data.id, {
        coverMessage: coverMessage.trim(),
        proposedPriceCents: Math.round(Number(price) * 100),
        currency: detail.data.currency,
        deliveryDays: Number(days),
        clarificationQuestions: questions.trim() || null,
      });
      setCoverMessage('');
      setNotice('Proposal submitted! Follow updates in My Proposals.');
      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit proposal.');
    } finally {
      setBusy(false);
    }
  }

  async function decide(proposalId: string, status: 'SHORTLISTED' | 'ACCEPTED' | 'REJECTED') {
    setError(null);
    try {
      const res = await freelanceApi.decideProposal(proposalId, status);
      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
      if (status === 'ACCEPTED' && res.engagementId) {
        navigate(`/freelancing/engagements/${res.engagementId}`);
      } else {
        setNotice(`Proposal marked ${status.toLowerCase()}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update proposal.');
    }
  }

  async function reportProject() {
    if (!detail.data) return;
    await freelanceApi.report({
      targetType: 'PROJECT',
      targetId: detail.data.id,
      reason: 'MISLEADING',
      details: 'Flagged from project detail page for review.',
    });
    setNotice('Project reported. Thank you for keeping the marketplace safe.');
  }

  return (
    <FreelanceShell
      title={detail.data?.title ?? 'Project Details'}
      subtitle={detail.data?.categoryName}
      breadcrumbs={[
        { label: 'U Freelancing', to: '/freelancing' },
        { label: 'Find Projects', to: '/freelancing/projects' },
        { label: detail.data?.title ?? 'Project' },
      ]}
    >
      {detail.isError && <Message tone="error" title="Project not found" />}
      {notice && <Message tone="success" title={notice} />}
      {error && <Message tone="error" title={error} />}

      {detail.data && (
        <div className={styles.stack}>
          <section className={styles.card}>
            <div className={styles.between}>
              <div className={styles.row}>
                <span className={`${styles.pill} ${styles.pillTeal}`}>{detail.data.status}</span>
                <span className={styles.pill}>{detail.data.workMode}</span>
                <span className={styles.pill}>{detail.data.experienceLevel}</span>
                {detail.data.isDemo && <SimulatedLabel>Demo project</SimulatedLabel>}
              </div>
              <div className={styles.row}>
                <ChatPreviewLink chat={detail.data.chat} />
                {!detail.data.isOwner && (
                  <Button variant="secondary" onClick={() => void reportProject()}>
                    <Flag size={14} aria-hidden="true" /> Report
                  </Button>
                )}
              </div>
            </div>

            <p>{detail.data.description}</p>

            <div className={styles.between}>
              <strong>Budget: {formatBudget(detail.data)}</strong>
              <span className={styles.muted}>
                Posted by {detail.data.client?.displayName ?? 'Client'}
                {detail.data.deadline ? ` · Target deadline ${detail.data.deadline}` : ''}
              </span>
            </div>

            {detail.data.skills.length > 0 && (
              <div className={styles.row}>
                {detail.data.skills.map((s) => (
                  <span key={s.id} className={styles.pill}>
                    {s.name}
                  </span>
                ))}
              </div>
            )}
          </section>

          {!detail.data.isOwner && detail.data.status === 'OPEN' && isFreelancer && (
            <section className={styles.card}>
              <h2>Submit a proposal</h2>
              {detail.data.myProposalStatus ? (
                <Message
                  tone="info"
                  title={`You already have a proposal (${detail.data.myProposalStatus})`}
                />
              ) : (
                <form onSubmit={submitProposal} className={styles.form}>
                  <label className={styles.field}>
                    <span className={styles.label}>Cover message</span>
                    <textarea
                      className={styles.textarea}
                      value={coverMessage}
                      onChange={(e) => setCoverMessage(e.target.value)}
                      placeholder="Explain your relevant experience, approach, and what is included…"
                      required
                    />
                  </label>
                  <div className={styles.fieldRow}>
                    <label className={styles.field}>
                      <span className={styles.label}>Proposed price ({detail.data.currency})</span>
                      <input
                        className={styles.input}
                        type="number"
                        min="1"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        required
                      />
                    </label>
                    <label className={styles.field}>
                      <span className={styles.label}>Estimated delivery (days)</span>
                      <input
                        className={styles.input}
                        type="number"
                        min="1"
                        max="365"
                        value={days}
                        onChange={(e) => setDays(e.target.value)}
                        required
                      />
                    </label>
                  </div>
                  <label className={styles.field}>
                    <span className={styles.label}>Clarification questions (optional)</span>
                    <input
                      className={styles.input}
                      value={questions}
                      onChange={(e) => setQuestions(e.target.value)}
                      placeholder="Any quick questions before kicking off?"
                    />
                  </label>
                  <div>
                    <Button type="submit" disabled={busy}>
                      {busy ? 'Submitting…' : 'Submit proposal'}
                    </Button>
                  </div>
                </form>
              )}
            </section>
          )}

          {detail.data.isOwner && (
            <section className={styles.stack}>
              <h2>Proposals received ({proposals.data?.items.length ?? 0})</h2>
              {(proposals.data?.items ?? []).length === 0 ? (
                <p className={styles.muted}>No proposals received yet.</p>
              ) : (
                (proposals.data?.items ?? []).map((p) => (
                  <article key={p.id} className={styles.card}>
                    <div className={styles.between}>
                      <div>
                        <strong>{p.freelancer?.displayName ?? 'Freelancer'}</strong>
                        <p className={styles.muted}>{p.freelancer?.headline ?? ''}</p>
                      </div>
                      <span className={`${styles.pill} ${styles.pillTeal}`}>{p.status}</span>
                    </div>
                    <p>{p.coverMessage}</p>
                    <div className={styles.between}>
                      <strong>
                        {formatMoney(p.proposedPriceCents, p.currency)} · {p.deliveryDays} days
                      </strong>
                      {(p.status === 'SUBMITTED' || p.status === 'SHORTLISTED') && (
                        <div className={styles.row}>
                          {p.status === 'SUBMITTED' && (
                            <Button
                              variant="secondary"
                              onClick={() => void decide(p.id, 'SHORTLISTED')}
                            >
                              Shortlist
                            </Button>
                          )}
                          <Button onClick={() => void decide(p.id, 'ACCEPTED')}>
                            Accept & start
                          </Button>
                          <Button variant="secondary" onClick={() => void decide(p.id, 'REJECTED')}>
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  </article>
                ))
              )}
            </section>
          )}
        </div>
      )}
    </FreelanceShell>
  );
}
