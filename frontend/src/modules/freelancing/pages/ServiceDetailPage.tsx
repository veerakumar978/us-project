import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import { useAccount } from '../../identity';
import { formatMoney, freelanceApi, type ServicePackageItem } from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import {
  ChatPreviewLink,
  PriceCardCompare,
  QuickHireModal,
  QuoteModal,
} from '../components/SharedPieces';
import styles from '../freelance.module.css';

export function ServiceDetailPage() {
  const { id = '' } = useParams();
  const account = useAccount();
  const [selectedPkg, setSelectedPkg] = useState<ServicePackageItem | null>(null);
  const [hireOpen, setHireOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const detail = useQuery({
    queryKey: ['freelance', 'service', id],
    queryFn: () => freelanceApi.service(id),
    enabled: Boolean(id),
  });

  const activePkg = selectedPkg ?? detail.data?.packages[0] ?? null;
  const canHire =
    Boolean(detail.data?.freelancer) &&
    account.roles.some((r) => r.code === 'CLIENT') &&
    detail.data?.freelancer?.id !== account.id;

  return (
    <FreelanceShell
      title={detail.data?.title ?? 'Service Details'}
      subtitle={detail.data?.categoryName}
      breadcrumbs={[
        { label: 'U Freelancing', to: '/freelancing' },
        { label: 'Explore Services', to: '/freelancing/services' },
        { label: detail.data?.title ?? 'Service' },
      ]}
    >
      {detail.isError && <Message tone="error" title="Service not found" />}
      {notice && <Message tone="success" title={notice} />}

      {detail.data && (
        <div className={styles.stack}>
          <div
            className={`${styles.cover} ${styles[`cover_${detail.data.coverTheme}`]}`}
            style={{ height: '8rem' }}
          >
            <span className={styles.coverTag}>{detail.data.categoryName}</span>
            {detail.data.isDemo && <span className={styles.coverTag}>Demo listing</span>}
          </div>

          <section className={styles.card}>
            <div className={styles.between}>
              <div>
                <h2>About this service</h2>
                {detail.data.freelancer && (
                  <p className={styles.muted}>
                    Offered by{' '}
                    <Link
                      to={`/freelancing/freelancers/${detail.data.freelancer.id}`}
                      className={styles.sectionLink}
                    >
                      {detail.data.freelancer.displayName}
                    </Link>
                    {detail.data.avgRating !== null
                      ? ` · ${detail.data.avgRating}★ (${detail.data.reviewCount})`
                      : ''}
                  </p>
                )}
              </div>
              <ChatPreviewLink chat={detail.data.chat} />
            </div>
            <p>{detail.data.description}</p>
          </section>

          <section className={styles.stack}>
            <div className={styles.between}>
              <h2>U Price Card — Compare packages</h2>
              {activePkg && (
                <span className={`${styles.pill} ${styles.pillTeal}`}>
                  Selected: {activePkg.tier} (
                  {formatMoney(activePkg.priceCents, activePkg.currency)})
                </span>
              )}
            </div>
            <PriceCardCompare
              packages={detail.data.packages}
              selectedId={activePkg?.id ?? null}
              onSelect={setSelectedPkg}
            />
            <div className={styles.row}>
              {canHire ? (
                <>
                  <Button onClick={() => setHireOpen(true)}>
                    Quick Hire {activePkg ? `(${activePkg.tier})` : ''}
                  </Button>
                  <Button variant="secondary" onClick={() => setQuoteOpen(true)}>
                    Request custom U Quote
                  </Button>
                </>
              ) : (
                <p className={styles.muted}>
                  {detail.data.isOwner
                    ? 'You own this service listing.'
                    : 'Add the Client role in Account to send a Quick Hire or quotation request.'}
                </p>
              )}
            </div>
          </section>

          {detail.data.reviews.length > 0 && (
            <section className={styles.stack}>
              <h2>Recent freelancer reviews</h2>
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
                </article>
              ))}
            </section>
          )}

          {hireOpen && detail.data.freelancer && (
            <QuickHireModal
              title={`Quick Hire — ${detail.data.title}`}
              defaultPriceCents={activePkg?.priceCents ?? 50000}
              defaultDays={activePkg?.deliveryDays ?? 7}
              defaultCurrency={activePkg?.currency ?? 'USD'}
              onClose={() => setHireOpen(false)}
              onSubmit={async (payload) => {
                await freelanceApi.createHiringRequest({
                  freelancerId: detail.data.freelancer!.id,
                  serviceId: detail.data.id,
                  packageId: activePkg?.id ?? null,
                  ...payload,
                });
                setNotice('Hiring request sent! Check Requests & Quotes to follow up.');
              }}
            />
          )}

          {quoteOpen && detail.data.freelancer && (
            <QuoteModal
              title={`Request U Quote — ${detail.data.title}`}
              onClose={() => setQuoteOpen(false)}
              onSubmit={async (payload) => {
                await freelanceApi.requestQuotation({
                  freelancerId: detail.data.freelancer!.id,
                  serviceId: detail.data.id,
                  ...payload,
                });
                setNotice('Quotation request sent! Track replies in Requests & Quotes.');
              }}
            />
          )}
        </div>
      )}
    </FreelanceShell>
  );
}
