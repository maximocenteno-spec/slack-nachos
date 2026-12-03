import { useTranslation } from 'react-i18next';
import Button from '../../common/buttons/Button/Button';
import type { RunnerModel } from '../useRunnerModel';
import styles from '../Runner.classes';

export const SEND_BUTTON_ID = 'runner-send-next';

interface RunnerButtonProps {
  model: RunnerModel;
}

export const SendNextButton = ({
  model,
  hideIconWhileSending = false,
}: RunnerButtonProps & { hideIconWhileSending?: boolean }) => (
  <Button
    id={SEND_BUTTON_ID}
    className={styles.send}
    size="lg"
    trailingIcon={hideIconWhileSending && model.pending === 'next' ? undefined : 'arrow-right'}
    disabled={!model.canSend}
    onClick={model.sendNext}
  >
    {model.actionLabel}
  </Button>
);

export const SkipButton = ({ model }: RunnerButtonProps) => {
  const { t } = useTranslation();
  if (!model.showSkip) return null;

  return (
    <Button
      className={styles.skip}
      variant="outlined"
      color="primary"
      size="lg"
      leadingIcon="skip"
      disabled={!model.canSkip}
      onClick={model.skipOnboarding}
    >
      {model.pending === 'skip' ? t('runner.skipping') : t('runner.skip')}
    </Button>
  );
};

export const UndoButton = ({ model, short = false }: RunnerButtonProps & { short?: boolean }) => {
  const { t } = useTranslation();

  return (
    <Button
      variant="outlined"
      size="lg"
      leadingIcon="undo"
      disabled={!model.canUndo}
      onClick={model.undo}
    >
      {short ? t('runner.undoShort') : t('runner.undo')}
      <kbd className={styles.shortcut}>{t('runner.undoShortcut')}</kbd>
    </Button>
  );
};
