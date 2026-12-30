import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../../../design-system/Button';
import { ErrorSummary } from '../../../design-system/ErrorSummary';
import { Message } from '../../../design-system/Message';
import { Actions, Page, Panel } from '../../../design-system/Page';
import {
  addRole,
  completeOnboardingStep,
  type OwnProfile,
  type RoleCode,
} from '../../../shared/api/identity';
import form from '../components/Form.module.css';
import { DetailsFields, detailsOf, detailsSchema } from '../components/profileFields';
import { SELF_SERVICE } from '../components/roleText';
import { SkillsAndInterests } from '../components/SkillsAndInterests';
import { useSaveProfile } from '../components/useSaveProfile';
import { useServerForm } from '../components/useServerForm';
import { useAccount } from '../session/accountContext';
import { ownProfileQuery, updateAccount } from '../session/session';

const STEPS = ['About you', 'Skills and interests', 'How you will use the platform'] as const;

/** PG-AUTH-06. The server remembers the step, so leaving and returning loses nothing saved. */
export function OnboardingPage() {
  const account = useAccount();
  const profile = useQuery(ownProfileQuery);
  const navigate = useNavigate();
  const client = useQueryClient();
  const [step, setStep] = useState<number>(account.onboardingStep ?? 1);
  const content = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) content.current?.focus();
  }, [step]);

  const show = (next: number) => {
    moved.current = true;
    setStep(next);
  };
  const finish = async () => {
    const updated = await completeOnboardingStep(step);
    if (step === STEPS.length) await navigate('/dashboard', { replace: true });
    else show(step + 1);
    updateAccount(client, updated);
  };

  const common = { onDone: finish, onBack: () => show(step - 1) };
  return (
    <Page title="Set up your profile">
      <ol className={form.steps} aria-label="Progress">
        {STEPS.map((name, index) => (
          <li key={name} aria-current={index + 1 === step ? 'step' : undefined}>
            {index + 1}. {name}
          </li>
        ))}
      </ol>
      <div ref={content} tabIndex={-1} role="group" aria-label={`Step ${step} of ${STEPS.length}`}>
        {profile.isError && (
          <Message tone="error" title="Your profile could not be loaded">
            <p>{profile.error.message}</p>
          </Message>
        )}
        {profile.isPending && <Message tone="info" title="Loading your profile…" />}
        {profile.data && step === 1 && <AboutYou profile={profile.data} {...common} />}
        {profile.data && step === 2 && <Choices profile={profile.data} {...common} />}
        {profile.data && step === 3 && <Roles {...common} />}
      </div>
    </Page>
  );
}

interface StepProps {
  onDone: () => Promise<void>;
  onBack: () => void;
}

function AboutYou({ profile, onDone }: StepProps & { profile: OwnProfile }) {
  const save = useSaveProfile();
  const { problems, busy, submit, field } = useServerForm({
    schema: detailsSchema,
    defaultValues: detailsOf(profile),
    save: async (values) => {
      await save.mutateAsync({ ...values, version: profile.version });
      await onDone();
    },
  });
  return (
    <form className={form.form} noValidate onSubmit={submit}>
      {problems.length > 0 && <ErrorSummary title="Not saved yet" problems={problems} />}
      <Panel title="About you">
        <DetailsFields field={field} withSummary={false} />
      </Panel>
      <Actions>
        <Button type="submit" busy={busy}>
          {busy ? 'Saving…' : 'Continue'}
        </Button>
      </Actions>
    </form>
  );
}

function Choices({ profile, onDone, onBack }: StepProps & { profile: OwnProfile }) {
  const save = useSaveProfile();
  const [skillIds, setSkillIds] = useState(profile.skills.map(({ id }) => id));
  const [interestIds, setInterestIds] = useState(profile.interests.map(({ id }) => id));
  const next = useMutation({
    mutationFn: async (keep: boolean) => {
      if (keep) await save.mutateAsync({ version: profile.version, skillIds, interestIds });
      await onDone();
    },
  });
  return (
    <StepForm next={next} onBack={onBack} submitLabel="Continue">
      <SkillsAndInterests
        skills={{ value: skillIds, onChange: setSkillIds }}
        interests={{ value: interestIds, onChange: setInterestIds }}
      />
    </StepForm>
  );
}

function Roles({ onDone, onBack }: StepProps) {
  const account = useAccount();
  const client = useQueryClient();
  const held = new Set(account.roles.map(({ code }) => code));
  const [chosen, setChosen] = useState<RoleCode[]>([]);
  const next = useMutation({
    mutationFn: async (keep: boolean) => {
      if (keep) for (const role of chosen) updateAccount(client, await addRole(role));
      await onDone();
      void client.invalidateQueries({ queryKey: ownProfileQuery.queryKey });
    },
  });
  return (
    <StepForm next={next} onBack={onBack} submitLabel="Finish">
      <fieldset className={form.roles}>
        <legend>How will you use the platform?</legend>
        <p>Choose any that fit. You can add more later from your account page.</p>
        {SELF_SERVICE.map(({ code, name, meaning }) => (
          <label key={code} className={form.role}>
            <input
              type="checkbox"
              checked={held.has(code) || chosen.includes(code)}
              disabled={held.has(code)}
              onChange={(event) =>
                setChosen(
                  event.target.checked ? [...chosen, code] : chosen.filter((item) => item !== code),
                )
              }
            />
            <strong>{name}</strong>
            <span>{meaning}</span>
          </label>
        ))}
      </fieldset>
    </StepForm>
  );
}

function StepForm(props: {
  next: ReturnType<typeof useMutation<void, Error, boolean>>;
  onBack: () => void;
  submitLabel: string;
  children: ReactNode;
}) {
  const { next, onBack, submitLabel, children } = props;
  const sending = useRef(false);
  const send = (keep: boolean) => {
    if (sending.current) return;
    sending.current = true;
    next.mutate(keep, {
      onSettled: () => {
        sending.current = false;
      },
    });
  };
  return (
    <form
      className={form.form}
      onSubmit={(event) => {
        event.preventDefault();
        send(true);
      }}
    >
      {next.isError && (
        <Message tone="error" title="Not saved yet">
          <p>{next.error.message}</p>
        </Message>
      )}
      <Panel>{children}</Panel>
      <Actions>
        <Button type="submit" busy={next.isPending}>
          {next.isPending ? 'Saving…' : submitLabel}
        </Button>
        <Button variant="secondary" busy={next.isPending} onClick={onBack}>
          Back
        </Button>
        <Button variant="secondary" busy={next.isPending} onClick={() => send(false)}>
          Skip for now
        </Button>
      </Actions>
    </form>
  );
}
