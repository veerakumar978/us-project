import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { z } from 'zod';
import { Button } from '../../../design-system/Button';
import { ErrorSummary } from '../../../design-system/ErrorSummary';
import { PasswordField, TextField } from '../../../design-system/Field';
import { ShieldIcon } from '../../../design-system/Icons';
import { Message } from '../../../design-system/Message';
import { Page, Panel } from '../../../design-system/Page';
import { SimulatedLabel } from '../../../design-system/Tag';
import form from '../components/Form.module.css';
import { useServerForm } from '../components/useServerForm';
import { useSession, useSessionEnded, useSignIn } from '../session/session';

const schema = z.object({
  email: z.string().trim().min(1, 'Enter your email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

/** PG-AUTH-02. Never says whether the email or the password was wrong. */
export function SignInPage() {
  const signIn = useSignIn();
  const ended = useSessionEnded();
  const demoMode = useSession().data?.demoMode;
  const locationState = useLocation().state as { email?: string; password?: string } | null;
  const prefillEmail = typeof locationState?.email === 'string' ? locationState.email : '';
  const prefillPassword = typeof locationState?.password === 'string' ? locationState.password : '';
  const {
    form: state,
    problems,
    busy,
    submit,
    field,
  } = useServerForm({
    schema,
    defaultValues: { email: prefillEmail, password: prefillPassword },
    save: (values) => signIn.mutateAsync(values),
    onRefused: () => {
      state.setValue('password', '');
      return false;
    },
  });
  return (
    <div className={form.signInReveal}>
      <Page
        title="Sign in"
        narrow
        eyebrow={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem' }}>
            <Link
              to="/"
              aria-label="Back to home"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.28rem 0.7rem',
                borderRadius: '999px',
                border: '1px solid rgba(20, 36, 72, 0.14)',
                background: 'rgba(255, 255, 255, 0.9)',
                color: '#142448',
                fontWeight: 600,
                fontSize: '0.8rem',
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Back
            </Link>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <ShieldIcon width={16} height={16} />
              Unified identity
            </span>
          </span>
        }
      >
        {ended && (
          <Message tone="info" title="Your session has ended">
            <p>Sign in again to continue.</p>
          </Message>
        )}
        {problems.length > 0 && <ErrorSummary title="You are not signed in" problems={problems} />}
        <Panel>
          <form className={form.form} noValidate onSubmit={submit}>
            <TextField label="Email" type="email" autoComplete="username" {...field('email')} />
            <PasswordField
              label="Password"
              autoComplete="current-password"
              {...field('password')}
            />
            <div>
              <Button type="submit" busy={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </Button>
            </div>
          </form>
        </Panel>
        <p className={form.switchLink}>
          New here? <Link to="/register">Create an account</Link>
        </p>
        {demoMode && (
          <aside className={form.demo} aria-label="Demo accounts">
            <SimulatedLabel>Demo accounts</SimulatedLabel>
            <p>Five invented people are ready to use. Your project team has their password.</p>
            <ul>
              <li>maya.torres@example.com, Freelancer</li>
              <li>daniel.brooks@example.com, Client</li>
              <li>priya.nair@example.com, Learner</li>
              <li>karen.whitfield@example.com, Recruiter</li>
              <li>sam.okafor@example.com, Freelancer and Client</li>
            </ul>
          </aside>
        )}
      </Page>
    </div>
  );
}
