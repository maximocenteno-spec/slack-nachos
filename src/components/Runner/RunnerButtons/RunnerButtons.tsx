import { useTranslation } from 'react-i18next';
import Button from '../../common/buttons/Button/Button';
import type { RunnerModel } from '../useRunnerModel';
import styles from '../Runner.classes';
import Tooltip from '../../common/Tooltip/Tooltip';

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

export const SkipButton = ({ model, alwaysVisible = false, compact = false, iconOnly = false }: RunnerButtonProps & { alwaysVisible?: boolean; compact?: boolean; iconOnly?: boolean }) => {
  const { t } = useTranslation();
  if (!model.showSkip && !alwaysVisible) return null;

  const button = (
    <Button
      className={`${styles.skip}${iconOnly ? ' runner-utility-icon' : ''}`}
      variant="outlined"
      color="primary"
      size="lg"
      leadingIcon="skip"
      disabled={!model.showSkip || !model.canSkip}
      aria-label={compact || iconOnly ? t('runner.skip') : undefined}
      onClick={model.skipOnboarding}
    >
      {!iconOnly && (model.pending === 'skip' ? t('runner.skipping') : compact ? 'Skip' : t('runner.skip'))}
    </Button>
  );
  return <Tooltip label="Skip is available for multi-step messages." variant="rich" tooltipClassName="runner-skip-help"><span className={iconOnly ? 'runner-utility-tooltip' : 'runner-skip-tooltip'}>{button}</span></Tooltip>;
};

export const UndoButton = ({ model, short = false, compact = false, iconOnly = false }: RunnerButtonProps & { short?: boolean; compact?: boolean; iconOnly?: boolean }) => {
  const { t } = useTranslation();

  const button = (
    <Button
      className={iconOnly ? 'runner-utility-icon' : undefined}
      variant="outlined"
      size="lg"
      leadingIcon="undo"
      disabled={!model.canUndo}
      title={compact && !iconOnly ? t('runner.undo') : undefined}
      aria-label={compact || iconOnly ? t('runner.undo') : undefined}
      onClick={model.undo}
    >
      {!iconOnly && <>{compact ? 'Undo' : short ? t('runner.undoShort') : t('runner.undo')}
      <kbd className={styles.shortcut}>{t('runner.undoShortcut')}</kbd></>}
    </Button>
  );
  return iconOnly ? <Tooltip label={t('runner.undo')}><span className="runner-utility-tooltip">{button}</span></Tooltip> : button;
};
