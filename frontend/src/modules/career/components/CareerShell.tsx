import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { useAccount } from '../../identity';
import styles from './CareerShell.module.css';

export type WorkspaceKind = 'candidate' | 'employer' | 'admin';

const CANDIDATE_NAV = [
  { label: 'Career Home', to: '/jobs', end: true },
  { label: 'Explore Jobs', to: '/jobs/explore' },
  { label: 'Career Twin', to: '/jobs/career-twin' },
  { label: 'Career DNA', to: '/jobs/career-dna' },
  { label: 'Skill Gap', to: '/jobs/skill-gap' },
  { label: 'Proof-to-Job', to: '/jobs/proof-to-job' },
  { label: 'Applications', to: '/jobs/applications' },
  { label: 'Interview Arena', to: '/jobs/interview-arena' },
  { label: 'Career Simulator', to: '/jobs/simulator' },
  { label: 'Saved', to: '/jobs/saved' },
];

const EMPLOYER_NAV = [
  { label: 'Dashboard', to: '/employer', end: true },
  { label: 'Company', to: '/employer/company' },
  { label: 'Post a Job', to: '/employer/jobs/new' },
  { label: 'Jobs', to: '/employer/jobs', end: true },
  { label: 'Talent Discovery', to: '/employer/talent-discovery' },
  { label: 'Compare', to: '/employer/compare' },
  { label: 'Hiring Pipeline', to: '/employer/pipeline' },
  { label: 'Assessments', to: '/employer/assessments' },
  { label: 'Interviews', to: '/employer/interviews' },
  { label: 'Talent Pool', to: '/employer/talent-pool' },
  { label: 'Analytics', to: '/employer/analytics' },
];

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin/career', end: true },
  { label: 'Verifications', to: '/admin/career/verifications' },
  { label: 'Job Moderation', to: '/admin/career/jobs' },
  { label: 'Reports', to: '/admin/career/reports' },
  { label: 'Roles', to: '/admin/career/roles' },
  { label: 'Audit Logs', to: '/admin/career/audit' },
];

export function CareerShell({
  workspace,
  title,
  subtitle,
  action,
  children,
}: {
  workspace: WorkspaceKind;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const account = useAccount();
  const canEmployer = account.permissions.includes('CAREER_EMPLOYER_ACCESS');
  const canAdmin = account.permissions.includes('ADMIN_AUDIT_VIEW');

  const navItems =
    workspace === 'employer' ? EMPLOYER_NAV : workspace === 'admin' ? ADMIN_NAV : CANDIDATE_NAV;
  const activeClass =
    workspace === 'employer'
      ? styles.employerActive
      : workspace === 'admin'
        ? styles.adminActive
        : styles.navLinkActive;
  const eyebrowClass =
    workspace === 'employer'
      ? `${styles.eyebrow} ${styles.employerEyebrow}`
      : workspace === 'admin'
        ? `${styles.eyebrow} ${styles.adminEyebrow}`
        : styles.eyebrow;
  const eyebrowText =
    workspace === 'employer'
      ? 'U CAREER · Employer & Recruiter Workspace'
      : workspace === 'admin'
        ? 'U CAREER · Platform Administration'
        : 'U CAREER · Beyond Jobs. Towards Your Future.';

  return (
    <div className={styles.shell}>
      <title>{`${title} – U CAREER`}</title>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <div>
            <span className={eyebrowClass}>{eyebrowText}</span>
            <h1 className={styles.title}>{title}</h1>
            {subtitle && <p className={styles.tagline}>{subtitle}</p>}
          </div>
          <div className={styles.switcherLinks}>
            {action}
            {workspace !== 'candidate' && (
              <Link to="/jobs" className={styles.switchLink}>
                Candidate
              </Link>
            )}
            {canEmployer && workspace !== 'employer' && (
              <Link to="/employer" className={styles.switchLink}>
                Employer
              </Link>
            )}
            {canAdmin && workspace !== 'admin' && (
              <Link to="/admin/career" className={styles.switchLink}>
                Admin
              </Link>
            )}
          </div>
        </div>

        <nav className={styles.nav} aria-label={`${workspace} workspace navigation`}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive ? `${styles.navLink} ${activeClass}` : styles.navLink
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <div className={styles.content}>{children}</div>
    </div>
  );
}
