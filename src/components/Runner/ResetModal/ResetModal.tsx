import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { runService } from '../../../services/runService';
import Button from '../../common/buttons/Button/Button';
import Checkbox from '../../common/Checkbox/Checkbox';
import Modal from '../../common/Modal/Modal';
import styles from './ResetModal.classes';

export interface ResetModalProps {
  open: boolean;
  onClose: () => void;
  onReset?: () => void;
}

const ResetModal = ({ open, onClose, onReset }: ResetModalProps) => {
  const { t } = useTranslation();
  const [removeFromSlack, setRemoveFromSlack] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (pending) return;
    onClose();
  };

  const confirm = async () => {
    setPending(true);
    setError(null);
    try {
      await runService.reset(removeFromSlack);
      onReset?.();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(t('runner.reset.errorDetail', { message }));
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={t('runner.reset.title')}
      description={t('runner.reset.description')}
      size="sm"
      closeDisabled={pending}
      footer={
        <>
          <Button variant="outlined" disabled={pending} onClick={close} data-autofocus>
            {t('runner.reset.cancel')}
          </Button>
          <Button disabled={pending} onClick={() => void confirm()}>
            {pending ? t('runner.reset.working') : t('runner.reset.confirm')}
          </Button>
        </>
      }
    >
      <div className={styles.option}>
        <Checkbox
          className={styles.checkbox}
          checked={removeFromSlack}
          disabled={pending}
          onChange={(event) => setRemoveFromSlack(event.target.checked)}
          label={
            <span className={styles.optionLabel}>
              <span className={styles.optionTitle}>{t('runner.reset.removeLabel')}</span>
              <span className={styles.optionHint}>{t('runner.reset.removeHint')}</span>
            </span>
          }
        />
      </div>
      {error ? <p className={styles.error}>{error}</p> : null}
    </Modal>
  );
};

export default ResetModal;
