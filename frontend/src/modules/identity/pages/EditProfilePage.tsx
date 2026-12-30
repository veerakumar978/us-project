import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useController } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { Button } from '../../../design-system/Button';
import { ButtonLink } from '../../../design-system/ButtonLink';
import { ErrorSummary } from '../../../design-system/ErrorSummary';
import { Message } from '../../../design-system/Message';
import { Actions, Page, Panel } from '../../../design-system/Page';
import type { OwnProfile } from '../../../shared/api/identity';
import form from '../components/Form.module.css';
import { LeaveWarning } from '../components/LeaveWarning';
import { DetailsFields, detailsOf, detailsSchema } from '../components/profileFields';
import { MOST_INTERESTS, MOST_SKILLS, SkillsAndInterests } from '../components/SkillsAndInterests';
import { useSaveProfile } from '../components/useSaveProfile';
import { useServerForm } from '../components/useServerForm';
import { ownProfileQuery } from '../session/session';

const schema = detailsSchema.extend({
  skillIds: z.array(z.number()).max(MOST_SKILLS),
  interestIds: z.array(z.number()).max(MOST_INTERESTS),
});

/** PG-COM-03 and PG-COM-04. */
export function EditProfilePage() {
  const client = useQueryClient();
  // Always starts from the newest version, and never replaces what the person is typing.
  const profile = useQuery({
    ...ownProfileQuery,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const [round, setRound] = useState(0);
  const reload = async () => {
    await client.refetchQueries({ queryKey: ownProfileQuery.queryKey });
    setRound((number) => number + 1);
  };
  return (
    <Page title="Edit profile">
      {profile.isError && (
        <Message tone="error" title="Your profile could not be loaded">
          <p>{profile.error.message}</p>
          <div>
            <Button variant="secondary" onClick={() => void profile.refetch()}>
              Try again
            </Button>
          </div>
        </Message>
      )}
      {!profile.isError && !profile.isFetchedAfterMount && (
        <Message tone="info" title="Loading your profile…" />
      )}
      {profile.isFetchedAfterMount && profile.data && (
        <EditForm key={round} profile={profile.data} onReload={reload} />
      )}
    </Page>
  );
}

function EditForm({ profile, onReload }: { profile: OwnProfile; onReload: () => Promise<void> }) {
  const navigate = useNavigate();
  const save = useSaveProfile();
  const [conflict, setConflict] = useState(false);
  const [version] = useState(profile.version);
  const {
    form: state,
    problems,
    busy,
    submit,
    field,
  } = useServerForm({
    schema,
    defaultValues: {
      ...detailsOf(profile),
      skillIds: profile.skills.map(({ id }) => id),
      interestIds: profile.interests.map(({ id }) => id),
    },
    save: async (values) => {
      setConflict(false);
      await save.mutateAsync({ ...values, version });
      await navigate('/profile', { state: { saved: true, leave: true } });
    },
    onRefused: (error) => {
      if (error.code !== 'VERSION_CONFLICT') return false;
      setConflict(true);
      return true;
    },
  });
  const skills = useController({ control: state.control, name: 'skillIds' });
  const interests = useController({ control: state.control, name: 'interestIds' });
  const { isDirty } = state.formState;
  const unsaved = useCallback(() => isDirty, [isDirty]);

  return (
    <form className={form.form} noValidate onSubmit={submit}>
      <LeaveWarning unsaved={unsaved} />
      {problems.length > 0 && (
        <ErrorSummary title="Your changes are not saved" problems={problems} />
      )}
      {conflict && (
        <Message tone="error" title="Your profile was changed somewhere else">
          <p>
            Loading the latest version removes what you typed here. Copy anything you want to keep
            first.
          </p>
          <div>
            <Button variant="secondary" onClick={() => void onReload()}>
              Load the latest version
            </Button>
          </div>
        </Message>
      )}
      <Panel title="About you">
        <DetailsFields field={field} withSummary />
      </Panel>
      <Panel>
        <SkillsAndInterests
          skills={{
            value: skills.field.value,
            onChange: skills.field.onChange,
            error: skills.fieldState.error?.message,
          }}
          interests={{
            value: interests.field.value,
            onChange: interests.field.onChange,
            error: interests.fieldState.error?.message,
          }}
        />
      </Panel>
      <Actions>
        <Button type="submit" busy={busy}>
          {busy ? 'Saving…' : 'Save changes'}
        </Button>
        <ButtonLink variant="secondary" to="/profile">
          Cancel
        </ButtonLink>
      </Actions>
    </form>
  );
}
