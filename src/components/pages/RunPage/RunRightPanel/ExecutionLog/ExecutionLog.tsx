import { useEffect, useRef, type HTMLAttributes } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import classNames from 'classnames';
import { useLogStore } from '../../../../../stores/logStore';
import styles from './ExecutionLog.classes';
import Icon from '../../../../common/Icon/Icon';
import { useLogWindowStore } from './logWindowStore';

export const LogConsole = ({ detached = false, headerProps }: { detached?: boolean; headerProps?: HTMLAttributes<HTMLElement> }) => {
  const { t } = useTranslation();
  const entries = useLogStore((state) => state.entries);
  const windowRef = useRef<HTMLDivElement>(null);
  const popup = useLogWindowStore(state => state.isOpen);
  const openWindow = useLogWindowStore(state => state.open);
  const closeWindow = useLogWindowStore(state => state.close);

  useEffect(() => {
    const element = windowRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [entries]);

  return (
    <section className="developer-log-console" aria-label="Run output">
      <header className="developer-log-heading" {...headerProps}>
        <span><Icon name="code" size="sm" />Run output</span>
        <button type="button" className="log-popout-button" onClick={detached ? closeWindow : openWindow}
          title={detached ? 'Return the log to the inspector' : 'Open a movable log panel inside the page'}>
          <Icon name={detached ? 'arrow-right' : 'expand'} size="sm" />
          {detached ? 'Dock log' : popup ? 'Show panel' : 'Float log'}
        </button>
      </header>
      <div ref={windowRef} className={`${styles.window} developer-log-window`} role="log" aria-label={t('inspector.tabs.log')}>
        {entries.length === 0 && <p className="developer-log-empty">Run activity will appear here.</p>}
        {entries.map((entry, index) => (
          <div key={entry.id} className={classNames(styles.line, 'developer-log-line')} data-tone={entry.tone}>
            <span className="developer-log-number" aria-hidden="true">{index + 1}</span>
            <div className="developer-log-content">
              <div className="developer-log-meta"><time className={styles.time}>{entry.time}</time><span className="developer-log-level">{{ info: 'INFO', success: 'OK', warning: 'WARN', error: 'ERROR' }[entry.tone]}</span></div>
              <code className="developer-log-message"><Trans i18nKey={entry.key} values={entry.values} components={{ b: <strong />, i: <em /> }} /></code>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default function ExecutionLog() { return <LogConsole />; }
