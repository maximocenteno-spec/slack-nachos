import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import type { ScenarioStats } from '../../../utils/scenario';
import Badge from '../../common/Badge/Badge';
import styles from './DemoOption.classes';

export interface DemoOptionProps {
  name: string;
  checked: boolean;
  current: boolean;
  stats?: ScenarioStats;
  disabled?: boolean;
  onSelect: () => void;
}

const DemoOption = ({ name, checked, current, stats, disabled, onSelect }: DemoOptionProps) => {
  const { t } = useTranslation();
  const optionClassName = classNames(styles.option, checked && styles.checked);

  return (
    <label className={optionClassName}>
      <input
        type="radio"
        name="demo"
        className={styles.radio}
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
      />
      <span className={styles.body}>
        <span className={styles.name}>{name}</span>
        {stats && <span className={styles.meta}>{t('demoPicker.stats', { ...stats })}</span>}
      </span>
      {current && <Badge color="primary">{t('demoPicker.current')}</Badge>}
    </label>
  );
};

export default DemoOption;
