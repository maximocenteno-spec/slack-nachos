import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import type { OnboardingView } from '../../../../../../utils/onboarding';
import type { SlackNames } from '../../../../../../utils/slackNames';
import Mrkdwn from './Mrkdwn';
import { ButtonPill } from './SlackBlocks';
import styles from './MessageBody.classes';

const STATUS_MARK = { complete: '✓', in_progress: '◐', pending: '○', error: '!' } as const;

const OnboardingTable = ({ view, names }: { view: OnboardingView; names: SlackNames }) => {
  const { t } = useTranslation();
  const fields = [
    view.initiatedBy && {
      label: t('messagePreview.onboarding.initiatedBy'),
      value: view.initiatedBy,
    },
    view.supplierId && { label: t('messagePreview.onboarding.supplierId'), value: view.supplierId },
    view.region && { label: t('messagePreview.onboarding.region'), value: view.region },
  ].filter((field): field is { label: string; value: string } => !!field);
  const hasFields = fields.length > 0;
  const showStepName = view.phase !== 'complete' && !!view.stepName;

  return (
    <div className={styles.blocks}>
      <p className={styles.header}>
        {t('messagePreview.onboarding.title', { supplier: view.supplier })}
      </p>
      {hasFields && (
        <div className={styles.fields}>
          {fields.map((field) => (
            <p key={field.label} className={styles.text}>
              <strong>{field.label}</strong>
              <br />
              {field.value}
            </p>
          ))}
        </div>
      )}
      <hr className={styles.divider} />
      <p className={styles.text}>
        <strong>
          {t(`messagePreview.onboarding.phase.${view.phase}`, {
            step: view.step,
            total: view.totalSteps,
          })}
        </strong>
        {showStepName && (
          <>
            <br />
            <strong>{view.stepName}</strong>
          </>
        )}
        {view.stepDescription && (
          <>
            <br />
            <Mrkdwn text={view.stepDescription} names={names} />
          </>
        )}
      </p>
      <ol className={styles.plan}>
        {view.sections.map((section) => (
          <li key={section.name} className={styles.planSection}>
            <span
              className={classNames(styles.planStatus, styles[section.status])}
              aria-label={t(`messagePreview.onboarding.status.${section.status}`)}
            >
              {STATUS_MARK[section.status]}
            </span>
            <div className={styles.planBody}>
              <span className={styles.planTitle}>{section.name}</span>
              <ul className={styles.planTasks}>
                {section.tasks.map((task) => (
                  <li key={task.name} className={classNames(task.done && styles.taskDone)}>
                    {task.done ? '✓ ' : '• '}
                    {task.name}
                    {task.agent && (
                      <span className={styles.mention}>
                        {' '}
                        {t('messagePreview.onboarding.via', { agent: task.agent })}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {section.sourceLabel && <span className={styles.context}>{section.sourceLabel}</span>}
            </div>
          </li>
        ))}
      </ol>
      <div className={styles.actions}>
        {view.buttons.map((button) => (
          <ButtonPill key={button.text} label={button.text} style={button.style} />
        ))}
      </div>
    </div>
  );
};

export default OnboardingTable;
