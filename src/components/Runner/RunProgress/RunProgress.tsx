import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import type { BeatState } from '../../../utils/run';
import styles from './RunProgress.classes';

export interface RunProgressProps {
  sent: number;
  beats: BeatState[];
  previewed?: number | null;
  partFill?: (number | null)[];
  /** Hide the "sent / total" label (Presenter Mode folds position into controls). */
  hideCount?: boolean;
}

const RunProgress = ({
  sent,
  beats,
  previewed = null,
  partFill = [],
  hideCount = false,
}: RunProgressProps) => {
  const { t } = useTranslation();
  const total = beats.filter((state) => state !== 'skipped' && state !== 'bypassed').length;

  return (
    <div className={styles.root}>
      {!hideCount && <span className={styles.count}>{t('runner.progress', { sent, total })}</span>}
      <div className={styles.segments}>
        {beats.map((state, index) => {
          const fill = state === 'next' ? (partFill[index] ?? 0) : 0;
          const isPartialFill = fill > 0 && fill < 1;
          const isPreviewed = index === previewed;
          const segmentClassName = classNames(styles[state], isPreviewed && styles.previewed);

          return (
            <span key={index} className={segmentClassName}
              data-state={state}
              role="img"
              aria-current={state === 'next' ? 'step' : undefined}
              aria-label={`Message ${index + 1} of ${beats.length}: ${state === 'next' ? 'current step' : state}`}>
              {isPartialFill && (
                <span className={styles.fill} style={{ width: `${(fill * 100).toFixed(2)}%` }} />
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export default RunProgress;
