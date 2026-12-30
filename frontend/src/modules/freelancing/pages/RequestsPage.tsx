import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Inbox } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button } from '../../../design-system/Button';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { formatMoney, freelanceApi, type QuotationItem } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import styles from '../freelance.module.css';

function QuoteReplyForm({ quote, onSent }: { quote: QuotationItem; onSent: () => void }) {
  const [title, setTitle] = useState(quote.title ?? '');
  const [scope, setScope] = useState(quote.scope ?? '');
  const [total, setTotal] = useState(quote.totalCents ? String(quote.totalCents / 100) : '500');
  const [days, setDays] = useState(quote.deliveryDays ? String(quote.deliveryDays) : '7');
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await freelanceApi.updateQuotation(quote.id, {
        action: 'SEND',
        title: title.trim(),
        scope: scope.trim(),
        totalCents: Math.round(Number(total) * 100),
        currency: 'USD',
        deliveryDays: Number(days),
        revisions: 2,
      });
      onSent();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={send} className={styles.form}>
      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span className={styles.label}>Quotation title</span>
          <input
            className={styles.input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Total amount (USD)</span>
          <input
            className={styles.input}
            type="number"
            min="1"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            required
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Delivery days</span>
          <input
            className={styles.input}
            type="number"
            min="1"
            value={days}
            onChange={(e) => setDays(e.target.value)}
            required
          />
        </label>
      </div>
      <label className={styles.field}>
        <span className={styles.label}>Scope of work</span>
        <textarea
          className={styles.textarea}
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          required
        />
      </label>
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Send U Quote terms'}
        </Button>
      </div>
    </form>
  );
}

export function RequestsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'hire' | 'quotes'>('hire');
  const [notice, setNotice] = useState<string | null>(null);

  const hires = useQuery({
    queryKey: ['freelance', 'hiring-requests'],
    queryFn: freelanceApi.hiringRequests,
  });
  const quotes = useQuery({
    queryKey: ['freelance', 'quotations'],
    queryFn: freelanceApi.quotations,
  });

  async function decideHire(
    id: string,
    status: 'ACCEPTED' | 'REJECTED' | 'REVISION_REQUESTED' | 'CANCELLED',
  ) {
    const res = await freelanceApi.decideHiringRequest(id, status);
    void queryClient.invalidateQueries({ queryKey: ['freelance'] });
    if (status === 'ACCEPTED' && res.engagementId) {
      navigate(`/freelancing/engagements/${res.engagementId}`);
    } else {
      setNotice(`Hiring request updated to ${status}.`);
    }
  }

  async function decideQuote(id: string, action: 'ACCEPT' | 'REJECT' | 'REQUEST_CHANGES') {
    const res = await freelanceApi.updateQuotation(id, { action });
    void queryClient.invalidateQueries({ queryKey: ['freelance'] });
    if (action === 'ACCEPT' && res.engagementId) {
      navigate(`/freelancing/engagements/${res.engagementId}`);
    } else {
      setNotice(`Quotation updated.`);
    }
  }

  return (
    <FreelanceShell
      title="Requests & U Quotes"
      subtitle="Respond to Quick Hire requests and custom quotations. Accepted terms lock and open a U Progress workspace."
      breadcrumbs={[{ label: 'U Freelancing', to: '/freelancing' }, { label: 'Requests & Quotes' }]}
    >
      <div className={styles.tabs} role="tablist" aria-label="Request categories">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'hire'}
          className={`${styles.tab} ${tab === 'hire' ? styles.tabActive : ''}`}
          onClick={() => setTab('hire')}
        >
          Quick Hire ({hires.data?.items.length ?? 0})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'quotes'}
          className={`${styles.tab} ${tab === 'quotes' ? styles.tabActive : ''}`}
          onClick={() => setTab('quotes')}
        >
          U Quotes ({quotes.data?.items.length ?? 0})
        </button>
      </div>

      {notice && <Message tone="success" title={notice} />}

      {tab === 'hire' ? (
        (hires.data?.items ?? []).length === 0 ? (
          <EmptyState
            icon={<Inbox size={24} aria-hidden="true" />}
            title="No Quick Hire requests yet"
            description="Send a request from any freelancer profile or service page."
          />
        ) : (
          <div className={styles.stack}>
            {(hires.data?.items ?? []).map((h) => (
              <article key={h.id} className={styles.card}>
                <div className={styles.between}>
                  <div>
                    <strong>
                      {h.isClient
                        ? `To ${h.freelancer?.displayName ?? 'Freelancer'}`
                        : `From ${h.client?.displayName ?? 'Client'}`}
                    </strong>
                    <p className={styles.muted}>
                      {formatMoney(h.proposedPriceCents, h.currency)} · {h.deliveryDays} days
                    </p>
                  </div>
                  <span className={`${styles.pill} ${styles.pillTeal}`}>{h.status}</span>
                </div>
                <p>{h.requirements}</p>
                {h.notes && <p className={styles.muted}>Notes: {h.notes}</p>}
                {h.status === 'PENDING' && (
                  <div className={styles.row}>
                    {h.isClient ? (
                      <Button
                        variant="secondary"
                        onClick={() => void decideHire(h.id, 'CANCELLED')}
                      >
                        Cancel request
                      </Button>
                    ) : (
                      <>
                        <Button onClick={() => void decideHire(h.id, 'ACCEPTED')}>
                          Accept & start
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => void decideHire(h.id, 'REVISION_REQUESTED')}
                        >
                          Request revision
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => void decideHire(h.id, 'REJECTED')}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )
      ) : (quotes.data?.items ?? []).length === 0 ? (
        <EmptyState
          icon={<Inbox size={24} aria-hidden="true" />}
          title="No U Quote requests yet"
          description="Clients can request tailored quotations directly from services or profiles."
        />
      ) : (
        <div className={styles.stack}>
          {(quotes.data?.items ?? []).map((q) => (
            <article key={q.id} className={styles.card}>
              <div className={styles.between}>
                <div>
                  <strong>
                    {q.title ?? 'Quotation request'} (rev {q.revisionNo})
                  </strong>
                  <p className={styles.muted}>
                    {q.isClient
                      ? `Freelancer: ${q.freelancer?.displayName ?? '—'}`
                      : `Client: ${q.client?.displayName ?? '—'}`}
                  </p>
                </div>
                <span className={`${styles.pill} ${styles.pillTeal}`}>{q.status}</span>
              </div>
              <p className={styles.muted}>Request: {q.requestNotes}</p>
              {q.scope && (
                <div>
                  <strong>
                    {formatMoney(q.totalCents, q.currency)} · {q.deliveryDays} days
                  </strong>
                  <p>{q.scope}</p>
                </div>
              )}

              {!q.isClient && (q.status === 'REQUESTED' || q.status === 'CHANGES_REQUESTED') && (
                <QuoteReplyForm
                  quote={q}
                  onSent={() => {
                    setNotice('Quotation terms sent to client.');
                    void queryClient.invalidateQueries({ queryKey: ['freelance'] });
                  }}
                />
              )}

              {q.isClient && q.status === 'SENT' && (
                <div className={styles.row}>
                  <Button onClick={() => void decideQuote(q.id, 'ACCEPT')}>
                    Accept quote & start
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => void decideQuote(q.id, 'REQUEST_CHANGES')}
                  >
                    Request changes
                  </Button>
                  <Button variant="secondary" onClick={() => void decideQuote(q.id, 'REJECT')}>
                    Reject
                  </Button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </FreelanceShell>
  );
}
