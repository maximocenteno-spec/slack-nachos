import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { nextIndex } from '@shared/rules';
import { runService } from '../../../services/runService';
import { useRunStore } from '../../../stores/runStore';
import Badge from '../../common/Badge/Badge';
import Button from '../../common/buttons/Button/Button';
import Card from '../../common/Card/Card';
import Toggle from '../../common/Toggle/Toggle';
import JumpForm from '../JumpForm/JumpForm';
import ResetModal from '../ResetModal/ResetModal';
import RunProgress from '../RunProgress/RunProgress';
import { SendNextButton, SkipButton, UndoButton } from '../RunnerButtons/RunnerButtons';
import StartFromModal from '../StartFromModal/StartFromModal';
import { isSendingAction } from '../runnerView';
import type { RunnerModel } from '../useRunnerModel';
import styles from '../Runner.classes';

const DefaultRunner = ({ model }: { model: RunnerModel }) => {
  const { t } = useTranslation();
  const [resetOpen, setResetOpen] = useState(false);
  const [startFromBeat, setStartFromBeat] = useState<number | null>(null);
  const sendAutomatically = useRunStore((state) => state.sendAutomatically);
  const setSendAutomatically = useRunStore((state) => state.setSendAutomatically);
  const { progress, messages, stage, onPreview } = model;

  const canStartFrom = (beat: number) => {
    const head = progress.heads[beat];
    return head?.id != null && !head.skip;
  };

  const runStartFrom = (beat: number, clearMessages: boolean) => {
    const stepId = progress.heads[beat]?.id;
    if (stepId == null) return;
    onPreview(null);
    void runService.startFrom(stepId, beat, clearMessages);
  };

  const replaysSentMessages = (beat: number) => {
    const start = messages.indexOf(progress.heads[beat]!);
    const next = nextIndex(messages);
    const backward = next === -1 || start < next;
    return backward && messages.slice(start).some((message) => message.displayed);
  };

  const startFrom = (beat: number) => {
    if (replaysSentMessages(beat)) setStartFromBeat(beat);
    else runStartFrom(beat, false);
  };

  return (
    <Card className={styles.root} padding="md" aria-label={t('runner.label')}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <h2 className={styles.title}>{model.title}</h2>
          {stage && (
            <Badge color="warning" className={styles.stage}>
              {t('runner.part', { current: stage.current, total: stage.total })}
            </Badge>
          )}
        </div>
        <Badge color={model.status.color} dot>
          {model.status.label}
        </Badge>
      </header>

      {model.route && <p className={styles.route}>{model.route}</p>}

      <RunProgress
        sent={progress.sent}
        beats={progress.beats}
        previewed={model.activePreview}
        partFill={model.partFill}
      />

      <div className={styles.actions}>
        <div className={styles.sendGroup}>
          <SendNextButton model={model} />
          <SkipButton model={model} />
        </div>
        <UndoButton model={model} />
        <Button
          variant="outlined"
          size="lg"
          leadingIcon="reset"
          disabled={!model.canReset}
          onClick={() => setResetOpen(true)}
        >
          {t('runner.reset.button')}
        </Button>
      </div>

      <div className={styles.controls}>
        <JumpForm
          total={progress.total}
          previewing={model.activePreview !== null}
          messageNumber={model.preview == null ? null : model.preview + 1}
          jumpIndex={model.activePreview}
          sending={isSendingAction(model.pending)}
          disabled={model.executing}
          onJump={onPreview}
          onBack={() => onPreview(null)}
          onStartFrom={startFrom}
          canStartFrom={canStartFrom}
        />

        <div className={styles.options}>
          <Toggle
            label={t('runner.sendAutomatically')}
            checked={sendAutomatically}
            onChange={(event) => setSendAutomatically(event.target.checked)}
          />
        </div>
      </div>

      {model.errorMessage && <p className={styles.error}>{model.errorMessage}</p>}

      {startFromBeat !== null && (
        <StartFromModal
          open
          beat={startFromBeat + 1}
          onClose={() => setStartFromBeat(null)}
          onConfirm={(clearMessages) => {
            setStartFromBeat(null);
            runStartFrom(startFromBeat, clearMessages);
          }}
        />
      )}

      {resetOpen && (
        <ResetModal open onClose={() => setResetOpen(false)} onReset={() => onPreview(null)} />
      )}
    </Card>
  );
};

export default DefaultRunner;
