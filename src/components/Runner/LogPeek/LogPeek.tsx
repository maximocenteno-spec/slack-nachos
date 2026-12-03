import { Trans, useTranslation } from 'react-i18next';
import { useLogStore } from '../../../stores/logStore';
import styles from '../Runner.classes';

const LogPeek = () => {
  const { t } = useTranslation();
  const latestLog = useLogStore((state) => state.entries[state.entries.length - 1] ?? null);
  if (!latestLog) return null;

  return (
    <div className={styles.logLine} aria-live="polite">
      <span className={styles.logLabel}>{t('runner.logPeek')}</span>
      <span className={styles.logTime}>[{latestLog.time}]</span>
      <span className={styles.logMessage}>
        <Trans
          i18nKey={latestLog.key}
          values={latestLog.values}
          components={{ b: <strong />, i: <em /> }}
        />
      </span>
    </div>
  );
};

export default LogPeek;
