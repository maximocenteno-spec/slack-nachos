import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../common/buttons/Button/Button';
import Icon from '../../common/Icon/Icon';
import Input from '../../common/Input/Input';
import Tooltip from '../../common/Tooltip/Tooltip';
import tooltipStyles from '../../common/Tooltip/Tooltip.classes';
import styles from './JumpForm.classes';

export interface JumpFormProps {
  total: number;
  children?: ReactNode;
  compact?: boolean;
  previewing: boolean;
  showBack?: boolean;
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
  children,
  compact = false,
  previewing,
  showBack = previewing,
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

  if (compact) return (
    <div className="developer-jump-form" role="group" aria-label="Preview a message">
      <label className="developer-inspect-field">
        <span>Preview message</span>
        <input className="developer-message-input" aria-label="Message number to preview" type="number"
          inputMode="numeric" min={1} max={total} step={1} value={value} disabled={disabled || total === 0}
          onChange={event => {
            const nextValue = event.target.value;
            setValue(nextValue);
            const number = Number(nextValue);
            if (!disabled && nextValue !== '' && Number.isInteger(number) && number >= 1 && number <= total)
              onJump(number - 1);
          }}
          onBlur={() => {
            if (!valid) setValue(messageNumber == null ? '' : String(messageNumber));
          }}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.preventDefault();
              if (!disabled && valid) onJump(beat - 1);
            }
          }} />
      </label>
      <Tooltip label="Enter a message number to preview it without moving playback. Run from here starts playback at the selected message." variant="rich">
        <button className="developer-inspect-help" type="button" aria-label="About previewing messages"><Icon name="info" size="sm" /></button>
      </Tooltip>
      <Button variant="simple" size="sm" disabled={disabled || !startable}
        title="Start playback at this message" onClick={() => {
          if (jumpIndex != null) onStartFrom(jumpIndex);
        }}>Run from here</Button>
      {showBack && <Button variant="simple" size="sm" className="developer-jump-back" leadingIcon="arrow-left"
        disabled={disabled || !previewing} onClick={onBack}>{t('runner.jump.back')}</Button>}
      {children}
    </div>
  );

  return (
    <form className={styles.root} onSubmit={event => {
      event.preventDefault();
      if (!disabled && valid) onJump(beat - 1);
    }}>
      <label className={styles.field}>
        <span className={styles.label}>{t('runner.jump.label')}</span>
        <Input className={styles.input} size="sm" type="number" min={1} max={total} value={value}
          disabled={disabled} onChange={event => setValue(event.target.value)} />
      </label>
      <Button type="submit" variant="outlined" size="sm" disabled={disabled || !valid}>{t('runner.jump.submit')}</Button>
      <Button variant="outlined" size="sm" disabled={disabled || !startable}
        onClick={() => { if (jumpIndex != null) onStartFrom(jumpIndex); }}>{t('runner.jump.startFrom')}</Button>
      {showBack && <Button variant="simple" size="sm" disabled={disabled || !previewing} onClick={onBack}>{t('runner.jump.back')}</Button>}
      {children}
      <Tooltip label={t('runner.jump.hint')} variant="rich" placement="right">
        <span className={tooltipStyles.info}><Icon name="info" size="sm" /></span>
      </Tooltip>
    </form>
  );
};

export default JumpForm;
