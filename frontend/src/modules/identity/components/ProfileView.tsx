import type { ReactNode } from 'react';
import { PinIcon } from '../../../design-system/Icons';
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
  const section = (title: string, content: ReactNode, prompt: string, wide = false) => {
    if (!content && !own) return null;
    return (
      <Panel title={title} className={wide ? styles.spanFull : undefined}>
        {content || <p className={styles.missing}>{prompt}</p>}
      </Panel>
    );
  };
  return (
    <div className={styles.layout}>
      <section className={styles.heroCard}>
        <div className={styles.cover} aria-hidden="true" />
        <div className={styles.heroBody}>
          <div className={styles.header}>
            <span className={styles.avatar} aria-hidden="true">
              {initials(displayName)}
            </span>
            <div className={styles.identity}>
              <h1>{displayName}</h1>
              {headline && <p className={styles.headline}>{headline}</p>}
              <div className={styles.metaRow}>
                {place && (
                  <span className={styles.place}>
                    <PinIcon width={15} height={15} />
                    {place}
                  </span>
                )}
                {profile.demoAccount && (
                  <SimulatedLabel>Demo account, invented person</SimulatedLabel>
                )}
              </div>
            </div>
          </div>
          {children && <div className={styles.heroActions}>{children}</div>}
        </div>
      </section>

      <div className={styles.bento}>
        {section(
          'About',
          summary && <p className={styles.text}>{summary}</p>,
          'Add a short introduction so that people know what you do.',
          true,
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
        {section(
          'Roles',
          <TagList label="Roles" items={roles.map(({ name }) => name)} />,
          '',
          true,
        )}
      </div>
    </div>
  );
}
