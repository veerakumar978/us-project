import { type ReactNode, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { LearnIcon } from '../../../design-system/Icons';
import type { LearnLanguage } from '../../../shared/api/learn';
import { useAccount } from '../../identity';
import { LANGUAGE_NAMES, LEARN_MESSAGES } from '../i18n/messages';
import styles from './LearnShell.module.css';

export function useLearnLanguage() {
  const [lang, setLang] = useState<LearnLanguage>(() => {
    try {
      const saved = sessionStorage.getItem('ulearn_lang');
      return saved === 'te' || saved === 'hi' ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const update = (next: LearnLanguage) => {
    setLang(next);
    try {
      sessionStorage.setItem('ulearn_lang', next);
    } catch {
      // ignore storage restrictions
    }
  };
  return { lang, setLang: update, t: LEARN_MESSAGES[lang] };
}

export function LearnShell({
  workspace,
  title,
  subtitle,
  action,
  lang,
  onLangChange,
  children,
}: {
  workspace: 'learner' | 'instructor' | 'mentor' | 'org' | 'admin';
  title: string;
  subtitle?: string;
  action?: ReactNode;
  lang?: LearnLanguage;
  onLangChange?: (l: LearnLanguage) => void;
  children: ReactNode;
}) {
  const account = useAccount();
  const canInstruct = account.permissions.includes('LEARN_INSTRUCT');
  const canMentor = account.permissions.includes('LEARN_MENTOR');
  const canOrg = account.permissions.includes('LEARN_ORG_MANAGE');
  const canAdmin = account.permissions.includes('LEARN_ADMIN_MANAGE');
  const t = LEARN_MESSAGES[lang ?? 'en'];

  const navItems =
    workspace === 'instructor'
      ? [
          { label: 'Dashboard', to: '/instructor', end: true },
          { label: 'My Courses', to: '/instructor/courses', end: true },
          { label: 'Create Course', to: '/instructor/courses/new' },
          { label: 'Review Queue', to: '/instructor/reviews' },
        ]
      : workspace === 'mentor'
        ? [{ label: 'Mentor Dashboard', to: '/mentor', end: true }]
        : workspace === 'org'
          ? [{ label: 'Organisation', to: '/org', end: true }]
          : workspace === 'admin'
            ? [
                { label: 'Overview', to: '/admin/learn', end: true },
                { label: 'Approvals', to: '/admin/learn/approvals' },
                { label: 'Instructors', to: '/admin/learn/instructors' },
                { label: 'Categories', to: '/admin/learn/categories' },
                { label: 'Governance', to: '/admin/learn/moderation' },
                { label: 'Audit Logs', to: '/admin/learn/audit' },
              ]
            : [
                { label: t.navHome, to: '/learn', end: true },
                { label: t.navExplore, to: '/learn/explore' },
                { label: t.navPaths, to: '/learn/paths' },
                { label: t.navProjects, to: '/learn/projects' },
                { label: t.navAssessments, to: '/learn/assessments' },
                { label: t.navLab, to: '/learn/lab' },
                { label: t.navLive, to: '/learn/live' },
                { label: t.navMentors, to: '/learn/mentors' },
                { label: t.navRevision, to: '/learn/revision' },
                { label: t.navCommunity, to: '/learn/community' },
                { label: t.navCertificates, to: '/learn/certificates' },
                { label: t.navPortfolio, to: '/learn/portfolio' },
                { label: t.navMyLearning, to: '/learn/my-learning' },
                { label: t.navResources, to: '/learn/resources' },
                { label: t.navSaved, to: '/learn/saved' },
              ];

  const activeCls =
    workspace === 'instructor' || workspace === 'mentor' || workspace === 'org'
      ? styles.instructorActive
      : workspace === 'admin'
        ? styles.adminActive
        : styles.active;

  const hasSwitches = workspace !== 'learner' || canInstruct || canMentor || canOrg || canAdmin;

  return (
    <div className={styles.shell}>
      <title>{`${title} – U LEARN`}</title>

      <aside className={styles.rail} aria-label="U LEARN sidebar">
        <div className={styles.railHead}>
          <span className={styles.iconBadge}>
            <LearnIcon width={19} height={19} />
          </span>
          <div className={styles.railTitle}>
            <span className={styles.moduleName}>U LEARN</span>
            <span className={styles.moduleCat}>{t.noAiBadge}</span>
          </div>
        </div>

        {hasSwitches && (
          <div className={styles.controls}>
            {workspace !== 'learner' && (
              <Link to="/learn" className={styles.switchLink}>
                Learner
              </Link>
            )}
            {canInstruct && workspace !== 'instructor' && (
              <Link to="/instructor" className={styles.switchLink}>
                Instructor
              </Link>
            )}
            {canMentor && workspace !== 'mentor' && (
              <Link to="/mentor" className={styles.switchLink}>
                Mentor
              </Link>
            )}
            {canOrg && workspace !== 'org' && (
              <Link to="/org" className={styles.switchLink}>
                Organisation
              </Link>
            )}
            {canAdmin && workspace !== 'admin' && (
              <Link to="/admin/learn" className={styles.switchLink}>
                Learn Admin
              </Link>
            )}
          </div>
        )}

        <nav className={styles.nav} aria-label={`u learn ${workspace} navigation`}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive ? `${styles.navLink} ${activeCls}` : styles.navLink
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {lang && onLangChange && (
          <select
            className={styles.select}
            aria-label={t.languageLabel}
            value={lang}
            onChange={(e) => onLangChange(e.target.value as LearnLanguage)}
          >
            {(['en', 'te', 'hi'] as LearnLanguage[]).map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_NAMES[code]}
              </option>
            ))}
          </select>
        )}
      </aside>

      <div className={styles.content}>
        <header className={styles.pageHead}>
          <div className={styles.headingText}>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.sub}>{subtitle ?? t.philosophy}</p>
          </div>
          {action && <div className={styles.controls}>{action}</div>}
        </header>

        <div className={styles.mobileTabs} role="group" aria-label="U LEARN sections">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive ? `${styles.mobileTab} ${activeCls}` : styles.mobileTab
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        {children}
      </div>
    </div>
  );
}

export { styles as learnStyles };
