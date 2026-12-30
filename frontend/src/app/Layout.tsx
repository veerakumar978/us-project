import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { BrandMark } from '../design-system/Icons';
import { useSession, useSignOut, WorkspaceSwitcher } from '../modules/identity';
import styles from './Layout.module.css';

/** Frame of every page. Full navigation for the five modules arrives in Step 9. */
export function Layout() {
  const user = useSession().data?.user;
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
            <Link to="/" className={styles.brand}>
              <BrandMark className={styles.logo} />
              <span className={styles.brandText}>
                <span className={styles.name}>Unified Social Networking Platform</span>
                <span className={styles.sub}>Nova5 Hybrid POC</span>
              </span>
            </Link>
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
              {user?.status === 'ACTIVE' && (
                <>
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
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <p className={styles.footerNote}>
            Unified Social Networking Platform · Phase 1 Hybrid POC · Not security-certified
          </p>
          <div className={styles.footerLinks}>
            <Link to="/status">System status</Link>
            <Link to="/">Home</Link>
          </div>
        </div>
      </footer>
      <ScrollRestoration />
    </>
  );
}
