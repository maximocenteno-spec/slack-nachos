import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import { useShellStore } from '../../../stores/shellStore';
import Button from '../../common/buttons/Button/Button';
import Card from '../../common/Card/Card';
import LogPeek from '../LogPeek/LogPeek';
import ResetModal from '../ResetModal/ResetModal';
import RunProgress from '../RunProgress/RunProgress';
import {
  SEND_BUTTON_ID,
  SendNextButton,
  SkipButton,
  UndoButton,
} from '../RunnerButtons/RunnerButtons';
import { formatElapsed } from '../runnerView';
import type { RunnerModel } from '../useRunnerModel';
import styles from '../Runner.classes';

const useElapsedSeconds = () => {
  const startedAt = useShellStore((state) => state.showStartedAt);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (startedAt == null) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  return startedAt == null ? 0 : Math.max(0, Math.floor((now - startedAt) / 1000));
};

const PresenterRunner = ({ model }: { model: RunnerModel }) => {
  const { t } = useTranslation();
  const elapsed = formatElapsed(useElapsedSeconds());
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    window.requestAnimationFrame(() => document.getElementById(SEND_BUTTON_ID)?.focus());
  }, []);

  return (
    <Card
      className={classNames(styles.root, styles.presenter)}
      padding="md"
      aria-label={t('runner.label')}
    >
      <div className={styles.presenterRow}>
        <div className={styles.sendBlock}>
          <SendNextButton model={model} hideIconWhileSending />
          <span className={styles.sendHint}>{t('runner.sendHint')}</span>
        </div>
        <SkipButton model={model} />
        <UndoButton model={model} short />
        <Button
          variant="outlined"
          size="lg"
          leadingIcon="reset"
          disabled={!model.canReset}
          onClick={() => setResetOpen(true)}
        >
          {t('runner.reset.button')}
        </Button>

        <div className={styles.presenterMeta}>
          <span className={styles.metaPosition}>{model.positionLabel}</span>
          <span
            className={styles.metaElapsed}
            aria-label={t('runner.elapsedLabel', { time: elapsed })}
          >
            {elapsed}
          </span>
        </div>
      </div>

      <RunProgress
        sent={model.progress.sent}
        beats={model.progress.beats}
        previewed={null}
        partFill={model.partFill}
        hideCount
      />

      {model.errorMessage && <p className={styles.error}>{model.errorMessage}</p>}
      <LogPeek />

      {resetOpen && (
        <ResetModal
          open
          onClose={() => setResetOpen(false)}
          onReset={() => model.onPreview(null)}
        />
      )}
    </Card>
  );
};

export default PresenterRunner;
