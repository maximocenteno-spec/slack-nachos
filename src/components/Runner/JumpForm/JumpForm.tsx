import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../common/buttons/Button/Button';
import Icon from '../../common/Icon/Icon';
import Input from '../../common/Input/Input';
import Tooltip from '../../common/Tooltip/Tooltip';
import tooltipStyles from '../../common/Tooltip/Tooltip.classes';
import styles from './JumpForm.classes';

export interface JumpFormProps {
  total: number;
  previewing: boolean;
  messageNumber?: number | null;
  jumpIndex?: number | null;
  sending?: boolean;
  disabled?: boolean;
  onJump: (index: number) => void;
  onBack: () => void;
  onStartFrom: (index: number) => void;
  canStartFrom?: (index: number) => boolean;
}

const JumpForm = ({
  total,
  previewing,
  messageNumber = null,
  jumpIndex = null,
  sending = false,
  disabled = false,
  onJump,
  onBack,
  onStartFrom,
  canStartFrom = () => true,
}: JumpFormProps) => {
  const { t } = useTranslation();
  const [value, setValue] = useState('1');
  const [syncedNumber, setSyncedNumber] = useState<number | null>(null);
  const [wasSending, setWasSending] = useState(sending);

  if (messageNumber !== syncedNumber) {
    setSyncedNumber(messageNumber);
    if (messageNumber != null) setValue(String(messageNumber));
  }

  if (sending !== wasSending) {
    setWasSending(sending);
    if (wasSending) setValue('1');
  }

  const beat = Number(value);
  const valid = Number.isInteger(beat) && beat >= 1 && beat <= total;
  const startable = previewing && jumpIndex != null && canStartFrom(jumpIndex);

  return (
    <form
      className={styles.root}
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled && valid) onJump(beat - 1);
      }}
    >
      <label className={styles.field}>
        <span className={styles.label}>{t('runner.jump.label')}</span>
        <Input
          className={styles.input}
          size="sm"
          type="number"
          min={1}
          max={total}
          value={value}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>
      <Button type="submit" variant="outlined" size="sm" disabled={disabled || !valid}>
        {t('runner.jump.submit')}
      </Button>
      <Button
        variant="outlined"
        size="sm"
        disabled={disabled || !startable}
        onClick={() => {
          if (jumpIndex != null) onStartFrom(jumpIndex);
        }}
      >
        {t('runner.jump.startFrom')}
      </Button>
      {previewing && (
        <Button variant="simple" size="sm" onClick={onBack}>
          {t('runner.jump.back')}
        </Button>
      )}
      <Tooltip label={t('runner.jump.hint')} variant="rich" placement="right">
        <span className={tooltipStyles.info}>
          <Icon name="info" size="sm" />
        </span>
      </Tooltip>
    </form>
  );
};

export default JumpForm;
