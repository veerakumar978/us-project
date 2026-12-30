import { ButtonLink } from '../../design-system/ButtonLink';
import { CheckIcon, ClockIcon, LayersIcon, LockIcon } from '../../design-system/Icons';
import { Message } from '../../design-system/Message';
import { Actions, Panel } from '../../design-system/Page';
import { MODULE_BY_ID, type ModuleId } from './moduleConfig';
import { ModuleShell } from './ModuleShell';
import styles from './ModulePreviewPage.module.css';

/**
 * Clean, honest placeholder page inside the real ModuleShell until each module's step is built.
 * Gives every nav link a crisp, working destination and documents planned scope & handoffs.
 */
export function ModulePreviewPage({
  moduleId,
  sectionTitle,
  sectionNote,
}: {
  moduleId: ModuleId;
  sectionTitle?: string;
  sectionNote?: string;
}) {
  const meta = MODULE_BY_ID[moduleId];
  const heading = sectionTitle ?? meta.name;
  const breadcrumbs = sectionTitle
    ? [
        { label: 'Dashboard', to: '/dashboard' },
        { label: meta.name, to: meta.path },
        { label: sectionTitle },
      ]
    : [{ label: 'Dashboard', to: '/dashboard' }, { label: meta.name }];

  return (
    <ModuleShell
      moduleId={moduleId}
      title={heading}
      subtitle={sectionNote ?? meta.tagline}
      breadcrumbs={breadcrumbs}
      primaryAction={
        <ButtonLink variant="secondary" to="/dashboard">
          Back to dashboard
        </ButtonLink>
      }
    >
      <Message tone="info" title={`${meta.buildOrder} — ${meta.featureCount} planned features`}>
        <p>
          The shared shell and navigation for <strong>{meta.name}</strong> are ready. Live database
          screens for this module have not been built yet, so no placeholder records are shown.
        </p>
      </Message>

      <div className={styles.grid}>
        <Panel title="Planned for this module">
          <ul className={styles.list}>
            {meta.plannedFeatures.map((item) => (
              <li key={item}>
                <span className={styles.check}>
                  <CheckIcon width={14} height={14} />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <div className={styles.side}>
          <Panel title="Cross-module connections">
            <ul className={styles.metaList}>
              {meta.handoffs.map((item) => (
                <li key={item}>
                  <LayersIcon width={16} height={16} className={styles.metaIcon} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Panel>

          {meta.audienceNote && (
            <Panel title="Privacy & visibility">
              <div className={styles.privacy}>
                <LockIcon width={16} height={16} className={styles.metaIcon} />
                <p>{meta.audienceNote}</p>
              </div>
            </Panel>
          )}

          <Panel title="Ready today">
            <div className={styles.ready}>
              <ClockIcon width={16} height={16} className={styles.metaIcon} />
              <p>
                Your single identity, profile, skills, and role switcher work across all modules.
              </p>
            </div>
            <Actions>
              <ButtonLink variant="secondary" to="/profile">
                View my profile
              </ButtonLink>
            </Actions>
          </Panel>
        </div>
      </div>
    </ModuleShell>
  );
}
