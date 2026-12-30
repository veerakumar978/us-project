import { useState } from 'react';
import { AlertTriangle, Download, ShieldCheck } from 'lucide-react';
import { Button } from '../../design-system/Button';
import { Message } from '../../design-system/Message';
import { SimulatedLabel } from '../../design-system/Tag';
import { useSession } from '../identity';
import styles from './LegalCompliancePage.module.css';

type Tab = 'terms' | 'privacy' | 'cookies' | 'dmca' | 'security';

const STORAGE_KEY = 'nova5_privacy_prefs_v1';

interface PrivacyPrefs {
  doNotSellOrShare: boolean;
  analyticsCookies: boolean;
  smsConsent: boolean;
  emailMarketing: boolean;
}

function loadPrefs(): PrivacyPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PrivacyPrefs;
  } catch {
    // Ignore storage issues in private browsing modes.
  }
  return {
    doNotSellOrShare: false,
    analyticsCookies: false,
    smsConsent: false, // TCPA: strictly unticked by default
    emailMarketing: false,
  };
}

function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

/** US Terms, CCPA/CPRA Privacy, Cookie Preferences, DMCA & Security Roadmap Center. */
export function LegalCompliancePage({ initialTab = 'terms' }: { initialTab?: Tab }) {
  const user = useSession().data?.user;
  const gpcActive =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl);

  const [tab, setTab] = useState<Tab>(initialTab);
  const [prefs, setPrefs] = useState<PrivacyPrefs>(() => ({
    ...loadPrefs(),
    ...(gpcActive ? { doNotSellOrShare: true } : {}),
  }));
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // DMCA Takedown demo form state
  const [dmcaName, setDmcaName] = useState('');
  const [dmcaEmail, setDmcaEmail] = useState('');
  const [dmcaUrl, setDmcaUrl] = useState('');
  const [dmcaNote, setDmcaNote] = useState('');
  const [dmcaDone, setDmcaDone] = useState(false);

  function savePrefs(next: PrivacyPrefs) {
    setPrefs(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors gracefully.
    }
    setSavedMsg('Privacy preferences saved locally in this browser (Demo).');
  }

  function exportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      notice: 'POC client-side export — Draft: for attorney review',
      account: user
        ? {
            displayName: user.displayName,
            email: user.email,
            status: user.status,
            roles: user.roles.map((r) => r.name),
            workspace: user.workspace,
          }
        : null,
      preferences: prefs,
      globalPrivacyControlDetected: gpcActive,
    };
    downloadFile('nova5-my-data.json', JSON.stringify(payload, null, 2), 'application/json');
  }

  function exportCsv() {
    const rows = [
      ['Field', 'Value'],
      ['Exported At', new Date().toISOString()],
      ['Display Name', user?.displayName ?? 'Visitor'],
      ['Email', user?.email ?? '—'],
      ['Roles', user?.roles.map((r) => r.name).join('; ') ?? '—'],
      ['Do Not Sell or Share', String(prefs.doNotSellOrShare)],
      ['Analytics Cookies', String(prefs.analyticsCookies)],
      ['TCPA SMS Consent', String(prefs.smsConsent)],
      ['GPC Signal Detected', String(gpcActive)],
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(',')).join('\n');
    downloadFile('nova5-my-data.csv', csv, 'text/csv;charset=utf-8');
  }

  return (
    <div className={styles.page}>
      <title>Privacy, Terms &amp; Legal Center – Unified Platform</title>

      <header className={styles.hero}>
        <span className={styles.draftBanner}>
          <AlertTriangle size={14} aria-hidden="true" />
          <span>Draft: for attorney review · Non-production POC</span>
        </span>
        <h1>Privacy, Terms &amp; Legal Center</h1>
        <p className={styles.lead}>
          Transparent US-oriented privacy controls, data export tools, cookie choices, Terms of
          Service, DMCA takedown intake, and honest security roadmap status. This platform does not
          claim third-party compliance certification.
        </p>
      </header>

      <div className={styles.tabs} role="tablist" aria-label="Legal and compliance sections">
        {(
          [
            ['terms', 'Terms of Service'],
            ['privacy', 'Privacy (CCPA/CPRA)'],
            ['cookies', 'Cookies & Consent'],
            ['dmca', 'DMCA & Guidelines'],
            ['security', 'Security Roadmap'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`${styles.tab} ${tab === key ? styles.tabActive : ''}`}
            onClick={() => {
              setTab(key);
              setSavedMsg(null);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {savedMsg && <Message tone="success" title={savedMsg} />}

      {tab === 'terms' && (
        <section className={styles.card}>
          <div className={styles.row}>
            <h2>Terms of Service</h2>
            <SimulatedLabel>Draft: for attorney review</SimulatedLabel>
          </div>
          <p className={styles.muted}>Effective date: 12/30/2026 · Nova5 Technologies (POC)</p>
          <ul className={styles.list}>
            <li>
              <strong>Single Account Responsibility:</strong> Keep login credentials confidential.
              Never enter real financial, health, or government ID data in this non-production POC.
            </li>
            <li>
              <strong>Simulated Payments &amp; Listings:</strong> Demo profiles, services, jobs,
              courses, and payment statuses are labeled clearly. No real funds are processed.
            </li>
            <li>
              <strong>FTC Disclosure Rule:</strong> Users sharing sponsored posts, affiliate links,
              or promotional content must clearly disclose the commercial relationship.
            </li>
            <li>
              <strong>Easy Cancellation:</strong> Deleting or cancelling an account must remain as
              simple as signing up — no dark patterns or hidden retention steps.
            </li>
            <li>
              <strong>Age Requirement (18+):</strong> This platform is intended for users age 18 and
              older (18+); accounts for users under 18 are not permitted until the client decides
              otherwise.
            </li>
          </ul>
        </section>
      )}

      {tab === 'privacy' && (
        <section className={styles.card}>
          <div className={styles.row}>
            <h2>Your US Privacy Rights (CCPA / CPRA)</h2>
            <SimulatedLabel>Draft: for attorney review</SimulatedLabel>
          </div>

          <p className={styles.muted}>
            Global Privacy Control (GPC) browser signal:{' '}
            <strong>
              {gpcActive ? 'Detected — opt-out honored automatically' : 'Not detected'}
            </strong>
          </p>

          <div className={styles.toggleRow}>
            <div>
              <label htmlFor="pref-dnss">
                <strong>Do Not Sell or Share My Personal Information</strong>
              </label>
              <p className={styles.muted}>
                Stops cross-context behavioral sharing. Automatically enabled if your browser sends
                a Global Privacy Control signal.
              </p>
            </div>
            <input
              id="pref-dnss"
              type="checkbox"
              className={styles.checkbox}
              checked={prefs.doNotSellOrShare}
              onChange={(event) => savePrefs({ ...prefs, doNotSellOrShare: event.target.checked })}
            />
          </div>

          <div className={styles.row}>
            <Button onClick={exportJson}>
              <Download size={15} aria-hidden="true" /> Export my data (JSON)
            </Button>
            <Button variant="secondary" onClick={exportCsv}>
              <Download size={15} aria-hidden="true" /> Export my data (CSV)
            </Button>
          </div>

          <p className={styles.muted}>
            To correct profile details, visit My Profile → Edit Profile. In production, account
            deletion requests erase personal data within statutory US state timelines (30–45 days).
          </p>
        </section>
      )}

      {tab === 'cookies' && (
        <section className={styles.card}>
          <div className={styles.row}>
            <h2>Cookies, CAN-SPAM &amp; TCPA Consent</h2>
            <SimulatedLabel>Draft: for attorney review</SimulatedLabel>
          </div>

          <div className={styles.toggleRow}>
            <div>
              <label htmlFor="pref-essential">
                <strong>Strictly Necessary Cookies (Always On)</strong>
              </label>
              <p className={styles.muted}>
                Required for secure session cookies (`__Host-sid`) and anti-forgery CSRF protection.
              </p>
            </div>
            <input
              id="pref-essential"
              type="checkbox"
              className={styles.checkbox}
              checked
              readOnly
              aria-disabled="true"
            />
          </div>

          <div className={styles.toggleRow}>
            <div>
              <label htmlFor="pref-analytics">
                <strong>Optional Preferences &amp; Analytics Cookies</strong>
              </label>
              <p className={styles.muted}>
                Remembers non-essential display preferences. Off by default until you opt in.
              </p>
            </div>
            <input
              id="pref-analytics"
              type="checkbox"
              className={styles.checkbox}
              checked={prefs.analyticsCookies}
              onChange={(event) => savePrefs({ ...prefs, analyticsCookies: event.target.checked })}
            />
          </div>

          <div className={styles.toggleRow}>
            <div>
              <label htmlFor="pref-email">
                <strong>Marketing Emails (CAN-SPAM)</strong>
              </label>
              <p className={styles.muted}>
                Optional product updates. Every email includes a one-click unsubscribe link and
                physical postal address: Nova5 Technologies, 100 Example Plaza, Austin, TX 78701
                (Placeholder).
              </p>
            </div>
            <input
              id="pref-email"
              type="checkbox"
              className={styles.checkbox}
              checked={prefs.emailMarketing}
              onChange={(event) => savePrefs({ ...prefs, emailMarketing: event.target.checked })}
            />
          </div>

          <div className={styles.toggleRow}>
            <div>
              <label htmlFor="pref-sms">
                <strong>SMS Marketing Texts (TCPA — separate unticked consent)</strong>
              </label>
              <p className={styles.muted}>
                I agree to receive optional promotional text messages. Consent is not a condition of
                using the platform. Msg &amp; data rates may apply. Reply STOP to opt out.
              </p>
            </div>
            <input
              id="pref-sms"
              type="checkbox"
              className={styles.checkbox}
              checked={prefs.smsConsent}
              onChange={(event) => savePrefs({ ...prefs, smsConsent: event.target.checked })}
            />
          </div>
        </section>
      )}

      {tab === 'dmca' && (
        <section className={styles.card}>
          <div className={styles.row}>
            <h2>DMCA Copyright Policy &amp; Community Guidelines</h2>
            <SimulatedLabel>Demo Form · Draft</SimulatedLabel>
          </div>
          <p className={styles.muted}>
            Respect intellectual property, keep discourse professional, and disclose sponsored
            posts. Submit a simulated DMCA takedown notice below to preview the intake flow:
          </p>

          {dmcaDone ? (
            <Message tone="success" title="Simulated DMCA notice logged (Demo)">
              No email was sent in this POC. In production, notices route to a registered DMCA
              agent.
            </Message>
          ) : (
            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault();
                setDmcaDone(true);
              }}
            >
              <label className={styles.field}>
                <span className={styles.label}>Full legal name</span>
                <input
                  className={styles.input}
                  value={dmcaName}
                  onChange={(e) => setDmcaName(e.target.value)}
                  required
                />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Contact email</span>
                <input
                  className={styles.input}
                  type="email"
                  value={dmcaEmail}
                  onChange={(e) => setDmcaEmail(e.target.value)}
                  required
                />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>URL of allegedly infringing content</span>
                <input
                  className={styles.input}
                  type="url"
                  placeholder="https://…"
                  value={dmcaUrl}
                  onChange={(e) => setDmcaUrl(e.target.value)}
                  required
                />
              </label>
              <label className={styles.field}>
                <span className={styles.label}>Description of copyrighted work</span>
                <textarea
                  className={styles.textarea}
                  value={dmcaNote}
                  onChange={(e) => setDmcaNote(e.target.value)}
                  required
                />
              </label>
              <div>
                <Button type="submit">Submit DMCA notice (Demo)</Button>
              </div>
            </form>
          )}
        </section>
      )}

      {tab === 'security' && (
        <section className={styles.card}>
          <div className={styles.row}>
            <ShieldCheck size={20} color="#1765e8" aria-hidden="true" />
            <h2>POC Status &amp; Production Roadmap</h2>
          </div>
          <table className={styles.statusTable}>
            <thead>
              <tr>
                <th>Area</th>
                <th>Status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Sessions, Argon2id, CSRF, RBAC, Audit Log</td>
                <td>
                  <span className={styles.chipOk}>Built</span>
                </td>
                <td>
                  PostgreSQL sessions, Helmet headers, Zod validation, server-side role checks
                </td>
              </tr>
              <tr>
                <td>Global Search / Command Palette (Ctrl/⌘ + K)</td>
                <td>
                  <span className={styles.chipOk}>Built</span>
                </td>
                <td>Full keyboard navigation across all 5 modules, profile, and legal pages</td>
              </tr>
              <tr>
                <td>CCPA/CPRA Controls, GPC Detection, JSON/CSV Export</td>
                <td>
                  <span className={styles.chipOk}>Built</span>
                </td>
                <td>Client-side browser preference persistence + real downloadable exports</td>
              </tr>
              <tr>
                <td>All 5 Modules (Connect, Freelance, Learn, Jobs, Chat)</td>
                <td>
                  <span className={styles.chipOk}>Built</span>
                </td>
                <td>Unified under one identity and Ice Blue + Royal Blue glassmorphism theme</td>
              </tr>
              <tr>
                <td>DMCA Intake, Payments &amp; Notifications</td>
                <td>
                  <span className={styles.chipDemo}>Simulated</span>
                </td>
                <td>Clearly labeled Demo / Simulated — zero real money or emails sent</td>
              </tr>
              <tr>
                <td>External OAuth 2.0, MFA, SOC 2 &amp; Attorney Legal Review</td>
                <td>
                  <span className={styles.chipPlan}>Planned</span>
                </td>
                <td>Production roadmap items; no certification claimed in this POC</td>
              </tr>
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
