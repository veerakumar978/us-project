import { ButtonLink } from '../../design-system/ButtonLink';
import {
  ArrowRightIcon,
  BriefcaseIcon,
  ChatIcon,
  ConnectIcon,
  JobsIcon,
  LayersIcon,
  LearnIcon,
  ShieldIcon,
  SparkIcon,
} from '../../design-system/Icons';
import { Actions } from '../../design-system/Page';
import { useSession } from '../identity';
import styles from './LandingPage.module.css';

const MODULES = [
  {
    name: 'U Connect',
    meaning: 'Build a professional network and share what you know.',
    icon: ConnectIcon,
    accent: 'teal',
    tag: 'Social & Feed',
  },
  {
    name: 'U Freelancing',
    meaning: 'Find projects, or people to do them.',
    icon: BriefcaseIcon,
    accent: 'navy',
    tag: 'Marketplace',
  },
  {
    name: 'U Learn',
    meaning: 'Discover courses, books and videos.',
    icon: LearnIcon,
    accent: 'sky',
    tag: 'Discovery',
  },
  {
    name: 'Unified Job Dashboard',
    meaning: 'Search jobs and follow your applications.',
    icon: JobsIcon,
    accent: 'emerald',
    tag: 'Careers',
  },
  {
    name: 'U Chat',
    meaning: 'Talk with the people you work with.',
    icon: ChatIcon,
    accent: 'indigo',
    tag: 'Messaging',
  },
] as const;

const PILLARS = [
  {
    title: 'One shared identity',
    detail: 'Switch between networking, freelancing, learning, and hiring with a single profile.',
    icon: LayersIcon,
  },
  {
    title: 'Role-checked backend',
    detail: 'Server-side permissions, PostgreSQL sessions, and CSRF protection on every action.',
    icon: ShieldIcon,
  },
  {
    title: 'Transparent simulation',
    detail: 'Every demo-only flow is labelled clearly so stakeholders always see what is live.',
    icon: SparkIcon,
  },
] as const;

/** PG-PUB-01. */
export function LandingPage() {
  const user = useSession().data?.user;
  return (
    <div className={styles.page}>
      <title>Welcome – Unified Platform</title>

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>
            <SparkIcon width={15} height={15} />
            Phase 1 Hybrid POC · Connected Ecosystem
          </span>
          <h1 className={styles.headline}>One account for your whole working life</h1>
          <p className={styles.lead}>
            Connect, find work, learn, apply and talk, with one profile that you fill in once.
          </p>
          <Actions>
            {user ? (
              <ButtonLink to="/dashboard">
                Go to dashboard
                <ArrowRightIcon width={17} height={17} />
              </ButtonLink>
            ) : (
              <>
                <ButtonLink to="/register">
                  Create account
                  <ArrowRightIcon width={17} height={17} />
                </ButtonLink>
                <ButtonLink variant="secondary" to="/sign-in">
                  Sign in
                </ButtonLink>
              </>
            )}
          </Actions>
          <ul className={styles.facts} aria-label="Platform highlights">
            <li>Single profile &amp; roles</li>
            <li>Accessible by design</li>
            <li>Zero real payment data</li>
          </ul>
        </div>

        <div className={styles.preview} aria-hidden="true">
          <div className={styles.previewCard}>
            <div className={styles.previewTop}>
              <span className={styles.dot} />
              <span className={styles.dot} />
              <span className={styles.dot} />
              <span className={styles.previewLabel}>Unified Identity Hub</span>
            </div>
            <div className={styles.previewProfile}>
              <div className={styles.previewAvatar}>MT</div>
              <div className={styles.previewMeta}>
                <strong>Maya Torres</strong>
                <span>Product Designer · Freelancer &amp; Pro</span>
              </div>
              <span className={styles.livePill}>Active</span>
            </div>
            <div className={styles.previewGrid}>
              <div className={styles.miniTile}>
                <ConnectIcon width={16} height={16} />
                <span>Connect</span>
              </div>
              <div className={styles.miniTile}>
                <BriefcaseIcon width={16} height={16} />
                <span>Freelance</span>
              </div>
              <div className={styles.miniTile}>
                <LearnIcon width={16} height={16} />
                <span>Learn</span>
              </div>
              <div className={styles.miniTile}>
                <JobsIcon width={16} height={16} />
                <span>Jobs</span>
              </div>
            </div>
            <div className={styles.previewChat}>
              <ChatIcon width={15} height={15} />
              <span>Context-aware chat links every opportunity</span>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="planned-heading">
        <div className={styles.sectionHead}>
          <div>
            <h2 id="planned-heading">What is planned</h2>
            <p className={styles.sectionSub}>
              Accounts and profiles work today. These five parts come next.
            </p>
          </div>
          <span className={styles.stageChip}>5 connected modules</span>
        </div>

        <ul className={styles.bento}>
          {MODULES.map(({ name, meaning, icon: Icon, accent, tag }) => (
            <li key={name} className={styles.moduleCard}>
              <div className={styles.cardTop}>
                <span className={`${styles.iconBox} ${styles[accent]}`}>
                  <Icon width={21} height={21} />
                </span>
                <span className={styles.moduleTag}>{tag}</span>
              </div>
              <h3>{name}</h3>
              <p>{meaning}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.pillars} aria-label="Architecture principles">
        {PILLARS.map(({ title, detail, icon: Icon }) => (
          <div key={title} className={styles.pillar}>
            <span className={styles.pillarIcon}>
              <Icon width={19} height={19} />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{detail}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
