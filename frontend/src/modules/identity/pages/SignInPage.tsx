import { Link } from 'react-router';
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
  const {
    form: state,
    problems,
    busy,
    submit,
    field,
  } = useServerForm({
    schema,
    defaultValues: { email: '', password: '' },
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
          <>
            <ShieldIcon width={16} height={16} />
            Unified identity
          </>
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
