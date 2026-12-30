import { Link } from 'react-router';
import { z } from 'zod';
import { Button } from '../../../design-system/Button';
import { ErrorSummary } from '../../../design-system/ErrorSummary';
import { PasswordField, TextField } from '../../../design-system/Field';
import { UserIcon } from '../../../design-system/Icons';
import { Message } from '../../../design-system/Message';
import { Page, Panel } from '../../../design-system/Page';
import form from '../components/Form.module.css';
import { useServerForm } from '../components/useServerForm';
import { useRegister, useSession } from '../session/session';

const schema = z.object({
  displayName: z.string().trim().min(1, 'Enter your name.').max(80, 'Use 80 characters or fewer.'),
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .pipe(z.email('Enter an email address like name@example.com.')),
  password: z
    .string()
    .min(12, 'Use at least 12 characters.')
    .max(128, 'Use 128 characters or fewer.'),
});

/** PG-AUTH-01. When the account exists, the guard moves on to verification. */
export function RegisterPage() {
  const register = useRegister();
  const demoMode = useSession().data?.demoMode;
  const {
    form: state,
    problems,
    busy,
    submit,
    field,
  } = useServerForm({
    schema,
    defaultValues: { displayName: '', email: '', password: '' },
    save: (values) => register.mutateAsync(values),
    onRefused: () => {
      state.setValue('password', '');
      return false;
    },
  });

  if (!demoMode) {
    return (
      <Page title="Create an account" narrow>
        <Message tone="info" title="Registration is not open yet" />
      </Page>
    );
  }
  const duplicate =
    register.error && 'code' in register.error && register.error.code === 'EMAIL_IN_USE';
  return (
    <Page
      title="Create an account"
      narrow
      eyebrow={
        <>
          <UserIcon width={16} height={16} />
          Get started
        </>
      }
    >
      <p>One account works across the whole platform.</p>
      {problems.length > 0 && (
        <ErrorSummary title="Your account was not created" problems={problems} />
      )}
      <Panel>
        <form className={form.form} noValidate onSubmit={submit}>
          <TextField label="Full name" autoComplete="name" {...field('displayName')} />
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            hint="Use an invented address such as name@example.com. No email is sent."
            {...field('email')}
          />
          <PasswordField
            label="Password"
            autoComplete="new-password"
            hint="At least 12 characters. A few unrelated words work well. Do not reuse a real password."
            {...field('password')}
          />
          <p className={form.note}>
            For people 18 or older (COPPA-safe). This is a demonstration, so please do not enter
            real personal information. By continuing, you review our <Link to="/terms">Terms</Link>{' '}
            and <Link to="/privacy">Privacy Policy</Link> (Draft).
          </p>
          <div>
            <Button type="submit" busy={busy}>
              {busy ? 'Creating account…' : 'Create account'}
            </Button>
          </div>
        </form>
      </Panel>
      <p className={form.switchLink}>
        {duplicate ? 'Is this your account? ' : 'Already have an account? '}
        <Link to="/sign-in">Sign in</Link>
      </p>
    </Page>
  );
}
