import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useSession, useSignOut, WorkspaceSwitcher } from '../modules/identity';
import styles from './Layout.module.css';

/** Frame of every page. The full navigation of the five modules is added in Step 9. */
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
    main.current?.focus();
  }, [pathname]);

  return (
    <>
      <a className={styles.skip} href="#main">
        Skip to main content
      </a>
      <header>
        <p className={styles.notice}>
          Non-production demonstration. Do not enter real information.
        </p>
        <div className={styles.bar}>
          <div className={styles.inner}>
            <Link to="/" className={styles.name}>
              Unified Social Networking Platform
            </Link>
            <nav className={styles.links} aria-label="Account">
              {user === null && (
                <>
                  <NavLink to="/sign-in">Sign in</NavLink>
                  <NavLink to="/register">Create account</NavLink>
                </>
              )}
              {user?.status === 'ACTIVE' && (
                <>
                  <NavLink to="/profile">My profile</NavLink>
                  <NavLink to="/account">Account</NavLink>
                </>
              )}
              {user && (
                <button
                  type="button"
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
      <ScrollRestoration />
    </>
  );
}
