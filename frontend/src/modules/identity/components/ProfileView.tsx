import type { ReactNode } from 'react';
import { Panel } from '../../../design-system/Page';
import { SimulatedLabel, TagList } from '../../../design-system/Tag';
import type { Profile } from '../../../shared/api/identity';
import styles from './ProfileView.module.css';

const initials = (name: string) => {
  const words = name.split(/\s+/).filter(Boolean);
  return [words[0], words.length > 1 ? words.at(-1) : undefined]
    .map((word) => (word ? [...word][0] : ''))
    .join('')
    .toUpperCase();
};

/**
 * The one way a person is shown, in every module. Missing sections are hidden, or explained when
 * people look at their own profile.
 */
export function ProfileView({
  profile,
  own = false,
  children,
}: {
  profile: Profile;
  own?: boolean;
  children?: ReactNode;
}) {
  const { displayName, headline, summary, city, state, skills, interests, roles } = profile;
  const place = [city, state].filter(Boolean).join(', ');
  const section = (title: string, content: ReactNode, prompt: string) => {
    if (!content && !own) return null;
    return <Panel title={title}>{content || <p className={styles.missing}>{prompt}</p>}</Panel>;
  };
  return (
    <>
      <Panel>
        <div className={styles.header}>
          <span className={styles.avatar} aria-hidden="true">
            {initials(displayName)}
          </span>
          <div className={styles.identity}>
            <h1>{displayName}</h1>
            {headline && <p className={styles.text}>{headline}</p>}
            {place && <p className={styles.place}>{place}</p>}
            {profile.demoAccount && <SimulatedLabel>Demo account, invented person</SimulatedLabel>}
          </div>
        </div>
        {children}
      </Panel>
      {section(
        'About',
        summary && <p className={styles.text}>{summary}</p>,
        'Add a short introduction so that people know what you do.',
      )}
      {section(
        'Skills',
        skills.length > 0 && <TagList label="Skills" items={skills.map(({ name }) => name)} />,
        'Add skills to help people find you.',
      )}
      {section(
        'Interests',
        interests.length > 0 && (
          <TagList label="Interests" items={interests.map(({ name }) => name)} />
        ),
        'Add interests to show what you want to hear about.',
      )}
      {section('Roles', <TagList label="Roles" items={roles.map(({ name }) => name)} />, '')}
    </>
  );
}
