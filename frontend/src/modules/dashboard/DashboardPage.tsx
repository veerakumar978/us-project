import { useQuery } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { Link } from 'react-router';
import { ButtonLink } from '../../design-system/ButtonLink';
import { EmptyState } from '../../design-system/EmptyState';
import {
  ArrowRightIcon,
  BookmarkIcon,
  ClockIcon,
  EditIcon,
  SparkIcon,
} from '../../design-system/Icons';
import { Message } from '../../design-system/Message';
import { CountUp, FadeContent } from '../../design-system/motion';
import { Actions, Panel } from '../../design-system/Page';
import { Skeleton } from '../../design-system/Skeleton';
import { hasModuleAccess, type OwnProfile } from '../../shared/api/identity';
import { useAccount, WORKSPACE_NAMES } from '../identity';
import { ownProfileQuery } from '../identity/session/session';
import { getQuickActions, MODULES } from '../shell';
import styles from './DashboardPage.module.css';

function completionOf(profile: OwnProfile) {
  const checks = [
    Boolean(profile.displayName.trim()),
    Boolean(profile.headline?.trim()),
    Boolean(profile.summary?.trim()),
    Boolean(profile.city?.trim() && profile.state?.trim()),
    profile.skills.length > 0,
    profile.interests.length > 0,
  ];
  const done = checks.filter(Boolean).length;
  return { done, total: checks.length, percent: Math.round((done / checks.length) * 100) };
}

/** PG-COM-01: Unified Home Dashboard (5 calm blocks, zero fake data). */
export function DashboardPage() {
  const account = useAccount();
  const profile = useQuery(ownProfileQuery);
  const firstName = account.displayName.trim().split(/\s+/)[0] || account.displayName;
  const workspaceName = WORKSPACE_NAMES[account.workspace];
  const quickActions = getQuickActions(account.workspace, account.roles);
  const progress = profile.data ? completionOf(profile.data) : null;
  const incomplete =
    Boolean(account.onboardingStep) || (progress !== null && progress.percent < 100);

  return (
    <div className={styles.page}>
      <title>Dashboard – Unified Platform</title>

      {/* Block 1: Welcome hero + smart profile reminder */}
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <span className={styles.workspaceBadge}>
            <SparkIcon width={14} height={14} />
            Working as: {workspaceName}
          </span>
          <h1>Welcome back, {firstName}</h1>
          <p className={styles.lead}>
            One profile powers every workspace. Jump into a module below or keep your identity up to
            date.
          </p>
          <Actions>
            <ButtonLink to={account.onboardingStep ? '/onboarding' : '/profile/edit'}>
              <EditIcon width={16} height={16} />
              {account.onboardingStep ? 'Continue setup' : 'Edit profile'}
            </ButtonLink>
            <ButtonLink variant="secondary" to="/connect">
              Open U Connect
              <ArrowRightIcon width={16} height={16} />
            </ButtonLink>
          </Actions>
        </div>

        <FadeContent className={styles.progressCard}>
          <div className={styles.progressHead}>
            <span>Profile strength</span>
            <strong>{progress ? <CountUp to={progress.percent} suffix="%" /> : '—'}</strong>
          </div>
          {profile.isPending && <Skeleton height="0.65rem" rounded />}
          {profile.isError && (
            <p className={styles.progressHint}>Profile details could not be loaded right now.</p>
          )}
          {progress && (
            <>
              <div
                className={styles.meter}
                role="progressbar"
                aria-label="Profile completion"
                aria-valuenow={progress.percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className={styles.meterFill} style={{ width: `${progress.percent}%` }} />
              </div>
              <p className={styles.progressHint}>
                {progress.done} of {progress.total} profile sections filled in.
              </p>
              {incomplete ? (
                <Link
                  to={account.onboardingStep ? '/onboarding' : '/profile/edit'}
                  className={styles.inlineLink}
                >
                  Finish your profile
                  <ArrowRightIcon width={14} height={14} />
                </Link>
              ) : (
                <Link to="/profile" className={styles.inlineLink}>
                  View public profile
                  <ArrowRightIcon width={14} height={14} />
                </Link>
              )}
            </>
          )}
        </FadeContent>
      </section>

      {account.onboardingStep && (
        <Message tone="info" title="Your profile setup is not finished">
          <p>
            <Link to="/onboarding">Continue setting up your profile</Link> so every module starts
            with your details.
          </p>
        </Message>
      )}

      {/* Block 2: Role-aware quick actions */}
      <section className={styles.section} aria-labelledby="quick-actions-heading">
        <div className={styles.sectionHead}>
          <h2 id="quick-actions-heading">Quick actions</h2>
          <span className={styles.sectionMeta}>Tailored for {workspaceName}</span>
        </div>
        <div className={styles.actionGrid}>
          {quickActions.map(({ title, description, to, icon: Icon, status }) => (
            <Link key={title} to={to} className={styles.actionCard}>
              <div className={styles.actionTop}>
                <span className={styles.actionIcon}>
                  <Icon width={18} height={18} />
                </span>
                <span
                  className={`${styles.statusPill} ${
                    status === 'Ready now' ? styles.readyPill : styles.previewPill
                  }`}
                >
                  {status}
                </span>
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Block 3: 5-Module Launchpad (3 + 2 balanced Bento) */}
      <section className={styles.section} aria-labelledby="modules-heading">
        <div className={styles.sectionHead}>
          <div>
            <h2 id="modules-heading">Your five workspaces</h2>
            <p className={styles.sectionSub}>
              Every workspace shares your single profile, skills, and sign-in session.
            </p>
          </div>
          <span className={styles.countChip}>5 live modules</span>
        </div>

        <ul className={styles.bento}>
          {MODULES.map(({ id, name, path, description, icon: Icon, accent, buildOrder }) => {
            const unlocked = hasModuleAccess(account, id);
            return (
              <li key={id} className={styles.moduleItem}>
                <Link
                  to={path}
                  className={styles.moduleCard}
                  style={unlocked ? undefined : { opacity: 0.65 }}
                >
                  <div className={styles.moduleTop}>
                    <span className={`${styles.moduleIcon} ${styles[accent]}`}>
                      {unlocked ? <Icon width={20} height={20} /> : <Lock size={19} aria-hidden="true" />}
                    </span>
                    <span className={styles.moduleBadge}>
                      {unlocked ? buildOrder : 'Locked'}
                    </span>
                  </div>
                  <div className={styles.moduleCopy}>
                    <h3>{name}</h3>
                    <p>
                      {unlocked
                        ? description
                        : 'Not included in your current Individual plan.'}
                    </p>
                  </div>
                  <div className={styles.moduleFoot}>
                    <span>{unlocked ? 'Open workspace' : 'Locked — Upgrade to Universal'}</span>
                    <ArrowRightIcon width={15} height={15} className={styles.moduleArrow} />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Block 4: Live Account Snapshot (real PostgreSQL numbers) */}
      <section className={styles.section} aria-labelledby="snapshot-heading">
        <div className={styles.sectionHead}>
          <h2 id="snapshot-heading">Identity snapshot</h2>
          <Link to="/profile" className={styles.sectionLink}>
            Open my profile
          </Link>
        </div>
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Skills</span>
            <strong className={styles.statValue}>
              {profile.data ? profile.data.skills.length : '—'}
            </strong>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Interests</span>
            <strong className={styles.statValue}>
              {profile.data ? profile.data.interests.length : '—'}
            </strong>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Assigned roles</span>
            <strong className={styles.statValue}>{account.roles.length}</strong>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Workspaces</span>
            <strong className={styles.statValue}>{account.workspaces.length}</strong>
          </div>
        </div>
      </section>

      {/* Block 5: Honest Empty States for Continue & Saved */}
      <div className={styles.bottomGrid}>
        <Panel title="Continue where you left off">
          <EmptyState
            headingLevel="h3"
            icon={<ClockIcon width={19} height={19} />}
            title="No module activity yet"
            description="Jump into U Connect, Freelancing, Jobs, or U Chat to pick up conversations, posts, and proposals from here."
            action={
              <ButtonLink variant="secondary" to="/connect">
                Open U Connect
              </ButtonLink>
            }
          />
        </Panel>

        <Panel title="Saved jobs & resources">
          <EmptyState
            headingLevel="h3"
            icon={<BookmarkIcon width={19} height={19} />}
            title="Nothing saved yet"
            description="Bookmark courses in U Learn or roles in Jobs to keep them easy to reach from your dashboard."
            action={
              <ButtonLink variant="secondary" to="/learn">
                Open U Learn
              </ButtonLink>
            }
          />
        </Panel>
      </div>
    </div>
  );
}
