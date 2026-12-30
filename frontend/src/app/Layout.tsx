import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { BrandMark } from '../design-system/Icons';
import { useSession, useSignOut, WorkspaceSwitcher } from '../modules/identity';
import { MODULES, NotificationsPopover } from '../modules/shell';
import styles from './Layout.module.css';

/** Shared application shell with global 5-module navigation, notifications bell, and mobile dock. */
export function Layout() {
  const user = useSession().data?.user;
  const active = user?.status === 'ACTIVE';
  const signOut = useSignOut();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const shown = useRef(pathname);

  // A new page does not reload the browser, so people using a screen reader are moved to it here.
  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <a className={styles.skip} href="#main">
        Skip to main content
      </a>
      <header className={styles.header}>
        <p className={styles.notice}>
          Non-production demonstration. Do not enter real information.
        </p>
        <div className={styles.barWrap}>
          <div className={styles.bar}>
            <Link to={active ? '/dashboard' : '/'} className={styles.brand}>
              <BrandMark className={styles.logo} />
              <span className={styles.brandText}>
                <span className={styles.name}>
                  {active ? 'Unified Platform' : 'Unified Social Networking Platform'}
                </span>
                <span className={styles.sub}>Nova5 Hybrid POC</span>
              </span>
            </Link>

            {active && (
              <nav className={styles.modules} aria-label="Modules">
                {MODULES.map(({ id, name, shortName, path, icon: Icon }) => (
                  <NavLink key={id} to={path} className={styles.moduleLink} aria-label={name}>
                    <Icon width={16} height={16} className={styles.moduleIcon} />
                    <span>{shortName === 'Work' ? 'Freelancing' : shortName}</span>
                  </NavLink>
                ))}
              </nav>
            )}

            <nav className={styles.links} aria-label="Account">
              {user === null && (
                <>
                  <NavLink to="/sign-in" className={styles.navLink}>
                    Sign in
                  </NavLink>
                  <NavLink to="/register" className={`${styles.navLink} ${styles.navCta}`}>
                    Create account
                  </NavLink>
                </>
              )}
              {active && (
                <>
                  <NotificationsPopover />
                  {user.permissions.includes('CAREER_EMPLOYER_ACCESS') && (
                    <NavLink to="/employer" className={styles.navLink}>
                      Employer
                    </NavLink>
                  )}
                  {user.permissions.includes('ADMIN_AUDIT_VIEW') && (
                    <NavLink to="/admin/career" className={styles.navLink}>
                      Admin
                    </NavLink>
                  )}
                  <NavLink to="/profile" className={styles.navLink}>
                    My profile
                  </NavLink>
                  <NavLink to="/account" className={styles.navLink}>
                    Account
                  </NavLink>
                </>
              )}
              {user && (
                <button
                  type="button"
                  className={styles.navButton}
                  aria-disabled={signOut.isPending || undefined}
                  onClick={() => {
                    if (!signOut.isPending) signOut.mutate();
                  }}
                >
                  Sign out
                </button>
              )}
            </nav>
          </div>
        </div>
        {user && <WorkspaceSwitcher account={user} />}
        {signOut.isError && (
          <p role="alert" className={styles.problem}>
            You are still signed in. {signOut.error.message}
          </p>
        )}
      </header>

      <main id="main" ref={main} className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>

      <footer className={`${styles.footer} ${active ? styles.footerWithDock : ''}`}>
        <div className={styles.footerInner}>
          <p className={styles.footerNote}>
            Unified Social Networking Platform · Phase 1 Hybrid POC · Not security-certified
          </p>
          <div className={styles.footerLinks}>
            {active && <Link to="/dashboard">Dashboard</Link>}
            <Link to="/status">System status</Link>
            <Link to="/">Home</Link>
          </div>
        </div>
      </footer>

      {active && (
        <nav className={styles.bottomDock} aria-label="Modules">
          {MODULES.map(({ id, name, shortName, path, icon: Icon }) => (
            <NavLink key={id} to={path} className={styles.dockLink} aria-label={name}>
              <Icon width={19} height={19} />
              <span>{shortName}</span>
            </NavLink>
          ))}
        </nav>
      )}

      <ScrollRestoration />
    </>
  );
}
