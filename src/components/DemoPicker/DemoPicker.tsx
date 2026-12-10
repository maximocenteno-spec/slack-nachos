import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRunStore } from '../../stores/runStore';
import { useScenarioStore } from '../../stores/scenarioStore';
import { scenarioStats } from '../../utils/scenario';
import Button from '../common/buttons/Button/Button';
import Icon from '../common/Icon/Icon';
import Tooltip from '../common/Tooltip/Tooltip';
import DemoPickerModal from './DemoPickerModal/DemoPickerModal';
import styles from './DemoPicker.classes';

const DemoPicker = () => {
  const { t } = useTranslation();
  const scenario = useScenarioStore((state) => state.scenario);
  const runPending = useRunStore((state) => state.pending !== null);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const name = scenario?.metadata.name || scenario?.filename || t('demoPicker.noDemo');
  const stats = scenario ? scenarioStats(scenario) : null;
  const openPicker = () => setOpen(true);

  return (
    <>
      <section className={styles.card} aria-label={t('demoPicker.activeDemo')}>
        <p className={styles.label}>{t('demoPicker.activeDemo')}</p>
        <p className={styles.name}>{name}</p>
        {stats && <p className={styles.meta}>{t('demoPicker.stats', { ...stats })}</p>}
        <Button
          className={styles.change}
          variant="outlined"
          fullWidth
          disabled={runPending}
          onClick={openPicker}
        >
          {t('demoPicker.change')}
        </Button>
      </section>

      <div className={styles.compact}>
        <Tooltip label="Switch demo" placement="right" offset={0} anchorSelector="[data-sidebar]">
        <Button
          ref={triggerRef}
          className="rail-nav-button"
          aria-haspopup="dialog"
          aria-expanded={open}
          variant="simple"
          aria-label={t('demoPicker.changeNamed', { name })}
          disabled={runPending}
          onClick={openPicker}
        >
          <span className="rail-nav-icon"><Icon name="switch" size="md" /></span>
        </Button>
        </Tooltip>
      </div>

      {open && <DemoPickerModal open onClose={() => { setOpen(false); triggerRef.current?.focus(); }} />}
    </>
  );
};

export default DemoPicker;
