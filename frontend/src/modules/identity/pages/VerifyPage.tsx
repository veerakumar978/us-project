import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Button } from '../../../design-system/Button';
import { ErrorSummary } from '../../../design-system/ErrorSummary';
import { TextField } from '../../../design-system/Field';
import { MailIcon } from '../../../design-system/Icons';
import { Message } from '../../../design-system/Message';
import { Page, Panel } from '../../../design-system/Page';
import { SimulatedLabel } from '../../../design-system/Tag';
import { getNewCode } from '../../../shared/api/identity';
import form from '../components/Form.module.css';
import { useServerForm } from '../components/useServerForm';
import { rememberDemoCode, useDemoCode, useVerify } from '../session/session';

const schema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code.'),
});

/** PG-AUTH-03. Shows the intended flow. Nothing is sent, and the label says so. */
export function VerifyPage() {
  const client = useQueryClient();
  const verify = useVerify();
  const code = useDemoCode();
  const newCode = useMutation({
    mutationFn: getNewCode,
    onSuccess: ({ verification }) => rememberDemoCode(client, verification),
  });
  const { problems, busy, submit, field } = useServerForm({
    schema,
    defaultValues: { code: '' },
    save: (values) => verify.mutateAsync(values.code),
  });
  return (
    <Page
      title="Verify your account"
      narrow
      eyebrow={
        <>
          <MailIcon width={16} height={16} />
          Confirmation step
        </>
      }
    >
      <aside className={form.demo} aria-label="Demo code">
        <SimulatedLabel>Simulated verification</SimulatedLabel>
        <p>
          No email was sent. A real service would send this code to you. Here it appears on the
          screen, so it does not prove who you are.
        </p>
        <div role="status">
          {code ? (
            <div className={form.codeBox}>
              <p>Your demo code, valid for 15 minutes:</p>
              <p className={form.code}>{code.code}</p>
            </div>
          ) : (
            <p>Get a new demo code to continue.</p>
          )}
        </div>
        <Button variant="secondary" busy={newCode.isPending} onClick={() => newCode.mutate()}>
          Get a new demo code
        </Button>
        {newCode.isError && <Message tone="error" title={newCode.error.message} />}
      </aside>
      {problems.length > 0 && (
        <ErrorSummary title="Your account is not verified yet" problems={problems} />
      )}
      <Panel>
        <form className={form.form} noValidate onSubmit={submit}>
          <TextField
            label="6-digit code"
            inputMode="numeric"
            autoComplete="one-time-code"
            {...field('code')}
          />
          <div>
            <Button type="submit" busy={busy}>
              {busy ? 'Verifying…' : 'Verify'}
            </Button>
          </div>
        </form>
      </Panel>
    </Page>
  );
}
