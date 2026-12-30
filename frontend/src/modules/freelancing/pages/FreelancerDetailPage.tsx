import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, MapPin, Star } from 'lucide-react';
import { useParams } from 'react-router';
import { Button } from '../../../design-system/Button';
import { EmptyState } from '../../../design-system/EmptyState';
import { Message } from '../../../design-system/Message';
import { SimulatedLabel } from '../../../design-system/Tag';
import { useAccount } from '../../identity';
import { formatMoney, freelanceApi } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import {
  AvailabilityBadge,
  ChatPreviewLink,
  initialsOf,
  QuickHireModal,
  QuoteModal,
  ServiceCard,
} from '../components/SharedPieces';
import styles from '../freelance.module.css';

export function FreelancerDetailPage() {
  const { id = '' } = useParams();
  const account = useAccount();
  const queryClient = useQueryClient();
  const [hireOpen, setHireOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const detail = useQuery({
    queryKey: ['freelance', 'freelancer', id],
    queryFn: () => freelanceApi.freelancer(id),
    enabled: Boolean(id),
  });

  const canHire = account.roles.some((r) => r.code === 'CLIENT') && account.id !== id;

  return (
    <FreelanceShell
      title={detail.data?.displayName ?? 'Freelancer Profile'}
      subtitle={detail.data?.headline ?? undefined}
      breadcrumbs={[
        { label: 'U Freelancing', to: '/freelancing' },
        { label: 'Freelancers', to: '/freelancing/freelancers' },
        { label: detail.data?.displayName ?? 'Profile' },
      ]}
    >
      {detail.isError && <Message tone="error" title="Freelancer profile not found" />}
      {notice && <Message tone="success" title={notice} />}

      {detail.data && (
        <div className={styles.stack}>
          <section className={styles.card}>
            <div className={styles.between}>
              <div className={styles.row}>
                <div className={`${styles.avatar} ${styles.avatarLg}`} aria-hidden="true">
                  {initialsOf(detail.data.displayName)}
                </div>
                <div className={styles.stack} style={{ gap: '0.35rem' }}>
                  <div className={styles.row}>
                    <AvailabilityBadge status={detail.data.availability} />
                    {detail.data.demoAccount && <SimulatedLabel>Demo profile</SimulatedLabel>}
                    {detail.data.avgRating !== null && (
                      <span className={styles.stars}>
                        <Star size={14} fill="#d97706" color="#d97706" aria-hidden="true" />
                        {detail.data.avgRating} ({detail.data.reviewCount} reviews)
                      </span>
                    )}
                  </div>
                  <p className={styles.muted}>
                    {detail.data.city || detail.data.state ? (
                      <>
                        <MapPin size={13} aria-hidden="true" />{' '}
                        {[detail.data.city, detail.data.state].filter(Boolean).join(', ')} ·{' '}
                      </>
                    ) : null}
                    {detail.data.completedProjects} completed projects ·{' '}
                    {detail.data.experienceLevel} level
                  </p>
                  <p className={styles.muted}>
                    {detail.data.hourlyRateCents
                      ? `${formatMoney(detail.data.hourlyRateCents, detail.data.currency)}/hr`
                      : 'Rate negotiable'}
                    {detail.data.startingPriceCents
                      ? ` · Projects from ${formatMoney(detail.data.startingPriceCents, detail.data.currency)}`
                      : ''}
                  </p>
                </div>
              </div>

              <div className={styles.row}>
                {canHire && (
                  <>
                    <Button onClick={() => setHireOpen(true)}>Quick Hire</Button>
                    <Button variant="secondary" onClick={() => setQuoteOpen(true)}>
                      Request U Quote
                    </Button>
                  </>
                )}
                <ChatPreviewLink chat={detail.data.chat} />
              </div>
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

          <section className={styles.stack}>
            <h2>U Proof — Portfolio</h2>
            {detail.data.portfolio.length === 0 ? (
              <EmptyState
                headingLevel="h3"
                title="No portfolio items yet"
                description="When this freelancer adds work samples, they appear here."
              />
            ) : (
              <div className={styles.grid}>
                {detail.data.portfolio.map((p) => (
                  <article key={p.id} className={styles.card}>
                    <div className={`${styles.cover} ${styles[`cover_${p.coverTheme}`]}`}>
                      <span className={styles.coverTag}>{p.roleLabel ?? 'Work sample'}</span>
                      {p.durationLabel && (
                        <span className={styles.coverTag}>{p.durationLabel}</span>
                      )}
                    </div>
                    <h3>{p.title}</h3>
                    <p className={styles.muted}>{p.description}</p>
                    <div className={styles.row}>
                      {p.tools.map((t) => (
                        <span key={t} className={styles.pill}>
                          {t}
                        </span>
                      ))}
                    </div>
                    {p.liveUrl && (
                      <a
                        href={p.liveUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className={styles.sectionLink}
                      >
                        Open live link <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className={styles.stack}>
            <h2>Published U Services</h2>
            {detail.data.services.length === 0 ? (
              <p className={styles.muted}>No active services published yet.</p>
            ) : (
              <div className={styles.grid}>
                {detail.data.services.map((s) => (
                  <ServiceCard
                    key={s.id}
                    item={s}
                    onToggleSave={async (sid) => {
                      await freelanceApi.toggleSaved('SERVICE', sid);
                      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
                    }}
                  />
                ))}
              </div>
            )}
          </section>

          <section className={styles.stack}>
            <h2>Reviews</h2>
            {detail.data.reviews.length === 0 ? (
              <p className={styles.muted}>No completed project reviews yet.</p>
            ) : (
              <div className={styles.stack}>
                {detail.data.reviews.map((r) => (
                  <article key={r.id} className={styles.card}>
                    <div className={styles.between}>
                      <strong>{r.reviewer?.displayName ?? 'Client'}</strong>
                      <span className={styles.stars}>
                        <Star size={13} fill="#d97706" color="#d97706" aria-hidden="true" />
                        {r.overallRating}/5
                      </span>
                    </div>
                    {r.comment && <p>{r.comment}</p>}
                    <p className={styles.muted}>
                      Communication {r.commRating}/5 · Quality {r.qualityRating}/5 · Delivery{' '}
                      {r.deliveryRating}/5
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          {hireOpen && (
            <QuickHireModal
              title={`Quick Hire ${detail.data.displayName}`}
              defaultPriceCents={detail.data.startingPriceCents ?? 50000}
              defaultDays={7}
              defaultCurrency={detail.data.currency}
              onClose={() => setHireOpen(false)}
              onSubmit={async (payload) => {
                await freelanceApi.createHiringRequest({
                  freelancerId: detail.data.id,
                  ...payload,
                });
                setNotice('Hiring request sent. Track it in Requests & Quotes.');
              }}
            />
          )}

          {quoteOpen && (
            <QuoteModal
              title={`Request U Quote from ${detail.data.displayName}`}
              onClose={() => setQuoteOpen(false)}
              onSubmit={async (payload) => {
                await freelanceApi.requestQuotation({ freelancerId: detail.data.id, ...payload });
                setNotice('Quotation request sent. Track it in Requests & Quotes.');
              }}
            />
          )}
        </div>
      )}
    </FreelanceShell>
  );
}
