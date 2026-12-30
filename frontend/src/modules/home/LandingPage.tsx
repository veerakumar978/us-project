import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CreditCard,
  MessageCircle,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router';
import { ButtonLink } from '../../design-system/ButtonLink';
import {
  AuroraWash,
  BlurText,
  LogoLoop,
  SpotlightCard,
  StarBorder,
} from '../../design-system/motion';
import { Actions } from '../../design-system/Page';
import { useSession } from '../identity';
import { CommercialPlans } from './CommercialPlans';
import styles from './LandingPage.module.css';

const MODULE_CARDS = [
  {
    name: 'Connect',
    meaning: 'Build your professional network.',
    to: '/connect',
    icon: Users,
    status: 'Live',
  },
  {
    name: 'Freelancing',
    meaning: 'Find and work on projects.',
    to: '/freelancing',
    icon: Briefcase,
    status: 'Live',
  },
  {
    name: 'Learn',
    meaning: 'Grow your skills.',
    to: '/learn',
    icon: BookOpen,
    status: 'Live',
  },
  {
    name: 'Jobs',
    meaning: 'Discover opportunities.',
    to: '/jobs',
    icon: Search,
    status: 'Live',
  },
  {
    name: 'Chat',
    meaning: 'Talk and collaborate.',
    to: '/chat',
    icon: MessageCircle,
    status: 'Live',
  },
] as const;

const QUICK_TILES = [
  { label: 'Connect', to: '/connect', icon: Users },
  { label: 'Freelance', to: '/freelancing', icon: Briefcase },
  { label: 'Learn', to: '/learn', icon: BookOpen },
  { label: 'Jobs', to: '/jobs', icon: Search },
] as const;

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

/** PG-PUB-01 — Full-bleed WebThreads backdrop with dark-transparent frosted glass UI. */
export function LandingPage() {
  const user = useSession().data?.user;
  const { state } = useLocation() as { state: { leave?: boolean } | null };

  // Signed-in users go straight to their clean light dashboard — no duplicate landing screen.
  // Skip redirecting while sign-out is navigating away from a private route.
  if (user?.status === 'ACTIVE' && !state?.leave) {
    return <Navigate to="/dashboard" replace />;
  }

  const hubName = 'Maya Torres';
  const hubRoles = 'Demo Preview · Freelancer & Pro';

  return (
    <div className={styles.page}>
      <title>Welcome – Unified Platform</title>

      <section className={styles.hero} aria-label="Unified Platform overview">
        <AuroraWash />
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>
            <Sparkles size={14} strokeWidth={2} className={styles.eyebrowIcon} aria-hidden="true" />
            <span>Phase 1 Hybrid POC · Connected Ecosystem</span>
            <span className={styles.eyebrowDot} aria-hidden="true" />
          </span>

          <h1 className={styles.headline}>
            <BlurText text="One account for your whole working life" />
          </h1>

          <p className={styles.lead}>
            Connect, find work, learn, apply and talk, with one profile that you fill in once.
          </p>

          <Actions>
            <StarBorder>
              <ButtonLink to="/register">
                <Rocket size={16} strokeWidth={2} aria-hidden="true" />
                <span>Create account</span>
                <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
              </ButtonLink>
            </StarBorder>
            <ButtonLink variant="secondary" to="/sign-in">
              Sign in
            </ButtonLink>
          </Actions>

          <ul className={styles.facts} aria-label="Platform highlights">
            <li>
              <ShieldCheck
                size={16}
                strokeWidth={1.85}
                className={styles.factIcon}
                aria-hidden="true"
              />
              <span>Single profile &amp; roles</span>
            </li>
            <li>
              <Zap size={16} strokeWidth={1.85} className={styles.factIcon} aria-hidden="true" />
              <span>Accessible by design</span>
            </li>
            <li>
              <CreditCard
                size={16}
                strokeWidth={1.85}
                className={styles.factIcon}
                aria-hidden="true"
              />
              <span>Zero real payment data</span>
            </li>
          </ul>
        </div>

        <div className={styles.hubWrap}>
          <div className={styles.hubCard}>
            <div className={styles.hubHead}>
              <span className={styles.hubTitle}>
                <Users size={16} strokeWidth={2} aria-hidden="true" />
                <span>Your Identity Hub</span>
              </span>
              <Link to="/sign-in" className={styles.viewProfileBtn}>
                <span>View Profile</span>
                <ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" />
              </Link>
            </div>

            <div className={styles.hubProfile}>
              <div className={styles.hubAvatar} aria-hidden="true">
                {initialsOf(hubName)}
              </div>
              <div className={styles.hubMeta}>
                <strong>{hubName}</strong>
                <span>{hubRoles}</span>
              </div>
              <span className={styles.activePill}>
                <span className={styles.activeDot} aria-hidden="true" />
                Preview
              </span>
            </div>

            <div className={styles.tileGrid}>
              {QUICK_TILES.map(({ label, icon: Icon }) => (
                <Link key={label} to="/sign-in" className={styles.quickTile}>
                  <span className={styles.tileLeft}>
                    <Icon
                      size={16}
                      strokeWidth={1.9}
                      className={styles.tileIcon}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </span>
                  <ArrowRight
                    size={14}
                    strokeWidth={1.8}
                    className={styles.tileArrow}
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>

            <Link to="/sign-in" className={styles.hubChatBar}>
              <MessageCircle size={16} strokeWidth={1.9} aria-hidden="true" />
              <span>Context-aware chat links every opportunity</span>
            </Link>
          </div>
        </div>
      </section>

      <LogoLoop
        label="Connected modules and platform standards"
        items={[
          'U Connect',
          'U Freelancing',
          'U Learn (EN · TE · HI)',
          'U Career & Jobs',
          'U Chat (Live SSE)',
          'Single Identity & Roles',
          'WCAG 2.2 AA Focus',
          'CCPA / CPRA Controls',
          'PostgreSQL Sessions',
        ]}
      />

      <CommercialPlans />

      <section className={styles.section} aria-labelledby="modules-heading">
        <div className={styles.sectionHead}>
          <div>
            <h2 id="modules-heading">All five workspaces</h2>
            <p className={styles.sectionSub}>
              Connect, Freelancing, Learn, Jobs, and Chat share one account and profile.
            </p>
          </div>
          <Link to="/register" className={styles.exploreBtn}>
            <span>Explore all modules</span>
            <ArrowRight size={14} strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>

        <ul className={styles.moduleRow}>
          {MODULE_CARDS.map(({ name, meaning, icon: Icon, status }) => (
            <li key={name} className={styles.moduleItem}>
              <SpotlightCard className={styles.moduleCardSpot}>
                <Link to="/sign-in" className={styles.moduleCard}>
                  <div className={styles.moduleTop}>
                    <span className={styles.moduleIconBox} aria-hidden="true">
                      <Icon size={18} strokeWidth={1.9} />
                    </span>
                    <div className={styles.moduleTitleRow}>
                      <h3>{name}</h3>
                      {status === 'Live' && <span className={styles.liveChip}>Live</span>}
                    </div>
                  </div>
                  <div className={styles.moduleBottom}>
                    <p>{meaning}</p>
                    <span className={styles.circleArrow} aria-hidden="true">
                      <ArrowRight size={14} strokeWidth={2.2} />
                    </span>
                  </div>
                </Link>
              </SpotlightCard>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
