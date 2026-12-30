import { Button } from '../../../design-system/Button';
import { ChoicePicker } from '../../../design-system/ChoicePicker';
import { Message } from '../../../design-system/Message';
import { useInterests, useSkills } from './reference';

export const MOST_SKILLS = 30;
export const MOST_INTERESTS = 20;

interface Part {
  value: number[];
  onChange: (value: number[]) => void;
  error?: string;
}

export function SkillsAndInterests({ skills, interests }: { skills: Part; interests: Part }) {
  const skillList = useSkills();
  const interestList = useInterests();
  const failed = [skillList, interestList].find((query) => query.isError);
  if (failed) {
    return (
      <Message tone="error" title="The lists could not be loaded">
        <p>{failed.error?.message}</p>
        <div>
          <Button variant="secondary" onClick={() => void failed.refetch()}>
            Try again
          </Button>
        </div>
      </Message>
    );
  }
  if (!skillList.data || !interestList.data) return <Message tone="info" title="Loading lists…" />;
  return (
    <>
      <ChoicePicker
        id="skillIds"
        label="Skills"
        noun="skills"
        most={MOST_SKILLS}
        options={skillList.data}
        {...skills}
      />
      <ChoicePicker
        id="interestIds"
        label="Interests"
        noun="interests"
        most={MOST_INTERESTS}
        options={interestList.data}
        {...interests}
      />
    </>
  );
}
