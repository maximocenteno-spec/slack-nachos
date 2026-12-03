import { useTranslation } from 'react-i18next';
import { useShellStore } from '../../stores/shellStore';
import PreviewToggle from '../pages/RunPage/ConversationPreview/PreviewToggle';
import Icon from '../common/Icon/Icon';
import styles from './Timeline.classes';

export interface TimelineHeaderProps {
  hasHistory: boolean;
}

const TimelineHeader = ({ hasHistory }: TimelineHeaderProps) => {
  const { t } = useTranslation();
  const presenter = useShellStore(s => s.presenterMode);

  return (
    <header className={styles.header}>
      <h2 className={styles.title}>{t('timeline.title')}</h2>
      {hasHistory && (
        <span className={styles.legend}>
          <span className={styles.legendIcon}>
            <Icon name="clock" size="sm" />
          </span>
          {t('timeline.historyLegend')}
        </span>
      )}
      <div className="timeline-header-controls">
        {presenter && <><PreviewToggle showLabel /><span className="timeline-control-divider" aria-hidden="true" /></>}
        <div id="timeline-quick-guide-slot" className="timeline-quick-guide-slot" />
      </div>
    </header>
  );
};

export default TimelineHeader;
