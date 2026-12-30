import { useMutation } from '@tanstack/react-query';
import {
  ArrowRight,
  Check,
  Copy,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { SimulatedLabel } from '../../design-system/Tag';
import {
  checkoutPlan,
  type PlanCheckoutResult,
  type PlanModuleId,
} from '../../shared/api/identity';
import styles from './CommercialPlans.module.css';

const MODULE_OPTIONS: { id: PlanModuleId; label: string; summary: string; price: number }[] = [
  { id: 'connect', label: 'U Connect', summary: 'Feed, SkillProof, U Help, Circles', price: 3 },
  { id: 'freelancing', label: 'U Freelancing', summary: 'Services, projects & proposals', price: 3 },
  { id: 'learn', label: 'U Learn', summary: 'Courses (EN/TE/HI), labs & mentors', price: 3 },
  { id: 'jobs', label: 'Jobs', summary: 'Career DNA, matching & tracking', price: 3 },
  { id: 'chat', label: 'U Chat', summary: 'Live messaging, groups & calls', price: 3 },
];

const UNIVERSAL_BENEFITS = [
  'All 5 workspaces unlocked under one login',
  'Cross-module links (Learn → Feed, Jobs/Projects → Chat)',
  'Full Freelancer, Client, Learner & Pro roles enabled',
  'Best value — saves $5 vs. buying all 5 modules ($15)',
];

function CredentialBox({
  creds,
  onCopy,
  copiedField,
}: {
  creds: PlanCheckoutResult;
  onCopy: (text: string, field: string) => void;
  copiedField: string | null;
}) {
  return (
    <div className={styles.credBox} role="status" aria-live="polite">
      <div className={styles.credHead}>
        <span className={styles.credTitle}>
          <KeyRound size={15} aria-hidden="true" />
          <strong>Your generated credentials</strong>
        </span>
        <span className={styles.paidBadge}>Paid {creds.priceLabel} (Simulated)</span>
      </div>

      <p className={styles.credWarn}>
        Copy and save these now — they disappear once you leave this page or sign in.
      </p>

      <div className={styles.credRow}>
        <span className={styles.credLabel}>Email</span>
        <code className={styles.credValue}>{creds.email}</code>
        <button
          type="button"
          className={styles.copyBtn}
          onClick={() => onCopy(creds.email, `${creds.planType}-email`)}
        >
          {copiedField === `${creds.planType}-email` ? (
            <>
              <Check size={13} aria-hidden="true" /> Copied
            </>
          ) : (
            <>
              <Copy size={13} aria-hidden="true" /> Copy
            </>
          )}
        </button>
      </div>

      <div className={styles.credRow}>
        <span className={styles.credLabel}>Password</span>
        <code className={styles.credValue}>{creds.password}</code>
        <button
          type="button"
          className={styles.copyBtn}
          onClick={() => onCopy(creds.password, `${creds.planType}-password`)}
        >
          {copiedField === `${creds.planType}-password` ? (
            <>
              <Check size={13} aria-hidden="true" /> Copied
            </>
          ) : (
            <>
              <Copy size={13} aria-hidden="true" /> Copy
            </>
          )}
        </button>
      </div>

      <div className={styles.credMeta}>
        <span>
          <strong>Access:</strong>{' '}
          {creds.planType === 'UNIVERSAL'
            ? 'All 5 modules unlocked'
            : creds.allowedModules
                .map((id) => MODULE_OPTIONS.find((m) => m.id === id)?.label ?? id)
                .join(', ')}
        </span>
        <Link to="/sign-in" className={styles.signInLink}>
          Sign in now <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

/** Two-option commercial plans showcase on the Homepage with simulated dynamic credential generation. */
export function CommercialPlans() {
  const [selected, setSelected] = useState<PlanModuleId[]>(['connect']);
  const [universalCreds, setUniversalCreds] = useState<PlanCheckoutResult | null>(null);
  const [individualCreds, setIndividualCreds] = useState<PlanCheckoutResult | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const universalMut = useMutation({
    mutationFn: () => checkoutPlan({ planType: 'UNIVERSAL' }),
    onSuccess: (data) => {
      setErrorMsg(null);
      setUniversalCreds(data);
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Checkout failed.'),
  });

  const individualMut = useMutation({
    mutationFn: () => checkoutPlan({ planType: 'INDIVIDUAL', modules: selected }),
    onSuccess: (data) => {
      setErrorMsg(null);
      setIndividualCreds(data);
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Checkout failed.'),
  });

  const toggleModule = (id: PlanModuleId) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const individualPrice = selected.length * 3;

  const copyText = (text: string, field: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedField(field);
    window.setTimeout(() => setCopiedField((cur) => (cur === field ? null : cur)), 2000);
  };

  return (
    <section className={styles.section} id="plans" aria-labelledby="plans-heading">
      <div className={styles.head}>
        <div>
          <span className={styles.kicker}>
            <Sparkles size={13} aria-hidden="true" />
            Flexible Commercial Access
          </span>
          <h2 id="plans-heading">Choose your access plan</h2>
          <p className={styles.sub}>
            Buy one Universal login for the whole platform, or pick only the exact modules you need
            — remaining modules stay locked.
          </p>
        </div>
        <SimulatedLabel>Simulated checkout · No real payment</SimulatedLabel>
      </div>

      {errorMsg && (
        <p className={styles.error} role="alert">
          {errorMsg}
        </p>
      )}

      <div className={styles.grid}>
        {/* Box 1: Universal Access */}
        <article className={`${styles.card} ${styles.cardFeatured}`}>
          <div className={styles.cardTop}>
            <div>
              <span className={styles.planBadgeBest}>
                <Unlock size={13} aria-hidden="true" /> Best value · All access
              </span>
              <h3>Universal Access</h3>
              <p className={styles.planDesc}>
                One dynamic credential unlocks every module, role, and internal integration across
                Nova5.
              </p>
            </div>
            <div className={styles.priceBlock}>
              <strong className={styles.price}>$10</strong>
              <span className={styles.priceNote}>one-time demo</span>
            </div>
          </div>

          <ul className={styles.benefits}>
            {UNIVERSAL_BENEFITS.map((item) => (
              <li key={item}>
                <Check size={15} className={styles.checkIcon} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className={styles.modulePills}>
            {MODULE_OPTIONS.map((m) => (
              <span key={m.id} className={styles.includedPill}>
                <Unlock size={12} aria-hidden="true" />
                {m.label}
              </span>
            ))}
          </div>

          <button
            type="button"
            className={styles.payPrimary}
            onClick={() => universalMut.mutate()}
            disabled={universalMut.isPending}
          >
            <ShieldCheck size={16} aria-hidden="true" />
            <span>
              {universalMut.isPending
                ? 'Generating universal credentials…'
                : 'Pay $10 & Generate Universal Credentials'}
            </span>
          </button>

          {universalCreds && (
            <CredentialBox creds={universalCreds} onCopy={copyText} copiedField={copiedField} />
          )}
        </article>

        {/* Box 2: Individual Module Access */}
        <article className={styles.card}>
          <div className={styles.cardTop}>
            <div>
              <span className={styles.planBadgeInd}>
                <Lock size={13} aria-hidden="true" /> Pay per module
              </span>
              <h3>Individual Module Access</h3>
              <p className={styles.planDesc}>
                Tick only the modules you want ($3 each). Unchecked modules show a lock icon and
                cannot be opened.
              </p>
            </div>
            <div className={styles.priceBlock}>
              <strong className={styles.price}>${individualPrice}</strong>
              <span className={styles.priceNote}>
                {selected.length} × $3
              </span>
            </div>
          </div>

          <div className={styles.checkboxList} role="group" aria-label="Select modules ($3 each)">
            {MODULE_OPTIONS.map((m) => {
              const checked = selected.includes(m.id);
              return (
                <label
                  key={m.id}
                  className={`${styles.checkRow} ${checked ? styles.checkRowActive : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleModule(m.id)}
                    className={styles.checkbox}
                  />
                  <span className={styles.checkCopy}>
                    <strong>{m.label}</strong>
                    <span>{m.summary}</span>
                  </span>
                  <span className={styles.checkPrice}>+${m.price}</span>
                </label>
              );
            })}
          </div>

          {selected.length === 5 && (
            <p className={styles.tip}>
              Tip: All 5 modules cost $15 here — Universal Access gives you all 5 for $10 (saves
              $5)!
            </p>
          )}

          <button
            type="button"
            className={styles.paySecondary}
            onClick={() => individualMut.mutate()}
            disabled={selected.length === 0 || individualMut.isPending}
          >
            <KeyRound size={16} aria-hidden="true" />
            <span>
              {selected.length === 0
                ? 'Select at least 1 module'
                : individualMut.isPending
                  ? 'Generating credentials…'
                  : `Pay $${individualPrice} & Generate Credentials`}
            </span>
          </button>

          {individualCreds && (
            <CredentialBox creds={individualCreds} onCopy={copyText} copiedField={copiedField} />
          )}
        </article>
      </div>
    </section>
  );
}
