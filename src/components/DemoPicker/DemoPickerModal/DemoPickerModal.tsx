import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import { useRunStore } from '../../../stores/runStore';
import { PanelRefreshError, useScenarioStore } from '../../../stores/scenarioStore';
import { useShellStore } from '../../../stores/shellStore';
import { scenarioStats } from '../../../utils/scenario';
import Button from '../../common/buttons/Button/Button';
import Input from '../../common/Input/Input';
import Modal from '../../common/Modal/Modal';
import DemoOption from '../DemoOption/DemoOption';
import styles from './DemoPickerModal.classes';

export interface DemoPickerModalProps {
  open: boolean;
  onClose: () => void;
}

const DemoPickerModal = ({ open, onClose }: DemoPickerModalProps) => {
  const { t } = useTranslation();
  const files = useScenarioStore((state) => state.files);
  const fileNames = useScenarioStore((state) => state.fileNames);
  const scenario = useScenarioStore((state) => state.scenario);
  const status = useScenarioStore((state) => state.status);
  const loadError = useScenarioStore((state) => state.error);
  const switchScenario = useScenarioStore((state) => state.switchScenario);
  const enterPresenterMode = useShellStore((state) => state.enterPresenterMode);
  const runPending = useRunStore((state) => state.pending !== null);

  const currentFile = scenario?.filename ?? null;
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = picked ?? currentFile;

  const visibleFiles = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return files;
    return files.filter((file) =>
      `${fileNames[file] ?? ''} ${file}`.toLowerCase().includes(needle),
    );
  }, [files, fileNames, query]);

  // Only a visible card can be switched to: a selection hidden by the search is ignored
  const canSwitch =
    !switching &&
    !runPending &&
    selected !== null &&
    selected !== currentFile &&
    visibleFiles.includes(selected);

  const trimmedQuery = query.trim();
  // A switch also sets status to "loading", but the file list is already loaded.
  const catalogPending = files.length === 0 && (status === 'idle' || status === 'loading');
  const catalogFailed = status === 'error' && files.length === 0;
  let emptyMessage = t('demoPicker.noDemos');
  if (catalogPending) {
    emptyMessage = t('demoPicker.loading');
  } else if (catalogFailed) {
    emptyMessage = t('demoPicker.loadFailed', { message: loadError ?? '' });
  } else if (trimmedQuery) {
    emptyMessage = t('demoPicker.noResults', { query: trimmedQuery });
  }

  const select = (file: string) => {
    setPicked(file);
    setError(null);
  };

  const close = () => {
    if (switching) return;
    setQuery('');
    setPicked(null);
    setError(null);
    onClose();
  };

  const handleSwitch = async () => {
    if (!canSwitch || !selected) return;
    setSwitching(true);
    setError(null);
    try {
      await switchScenario(selected);
      enterPresenterMode();
      setQuery('');
      setPicked(null);
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(
        t(
          err instanceof PanelRefreshError ? 'demoPicker.refreshFailed' : 'demoPicker.switchFailed',
          {
            message,
          },
        ),
      );
    } finally {
      setSwitching(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      closeDisabled={switching}
      title={t('demoPicker.title')}
      description={t('demoPicker.description')}
      footer={
        <>
          <Button variant="outlined" disabled={switching} onClick={close}>
            {t('demoPicker.cancel')}
          </Button>
          <Button disabled={!canSwitch} onClick={() => void handleSwitch()}>
            {switching ? t('demoPicker.switching') : t('demoPicker.switch')}
          </Button>
        </>
      }
    >
      <div className={styles.content}>
        <Input
          type="search"
          leadingIcon="search"
          placeholder={t('demoPicker.search')}
          aria-label={t('demoPicker.search')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          data-autofocus
        />

        {visibleFiles.length ? (
          <div className={styles.list} role="radiogroup" aria-label={t('demoPicker.title')}>
            {visibleFiles.map((file) => {
              const isCurrent = file === currentFile;
              const optionStats = isCurrent && scenario ? scenarioStats(scenario) : undefined;
              return (
                <DemoOption
                  key={file}
                  name={fileNames[file] ?? file}
                  checked={file === selected}
                  current={isCurrent}
                  stats={optionStats}
                  disabled={switching}
                  onSelect={() => select(file)}
                />
              );
            })}
          </div>
        ) : (
          <p
            className={classNames(styles.empty, catalogFailed && styles.error)}
            role={catalogFailed ? 'alert' : undefined}
          >
            {emptyMessage}
          </p>
        )}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
};

export default DemoPickerModal;
