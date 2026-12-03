import { useTranslation } from 'react-i18next';
import Icon from '../common/Icon/Icon';
import styles from './Timeline.classes';

const TimelineAllSent = () => {
  const { t } = useTranslation();

  return (
    <p className={styles.end}>
      <Icon name="check" size="sm" />
      {t('timeline.allSent')}
    </p>
  );
};

export default TimelineAllSent;
