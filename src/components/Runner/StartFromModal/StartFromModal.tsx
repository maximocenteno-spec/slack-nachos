import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../common/buttons/Button/Button';
import Checkbox from '../../common/Checkbox/Checkbox';
import Modal from '../../common/Modal/Modal';
import styles from '../ResetModal/ResetModal.classes';

export interface StartFromModalProps {
  open: boolean;
  beat: number;
  onClose: () => void;
  onConfirm: (clearMessages: boolean) => void;
}

const StartFromModal = ({ open, beat, onClose, onConfirm }: StartFromModalProps) => {
  const { t } = useTranslation();
  const [clearMessages, setClearMessages] = useState(false);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('runner.startFrom.title', { number: beat })}
      description={t('runner.startFrom.description')}
      size="sm"
      footer={
        <>
          <Button variant="outlined" onClick={onClose}>
            {t('runner.startFrom.cancel')}
          </Button>
          <Button onClick={() => onConfirm(clearMessages)} data-autofocus>
            {t('runner.startFrom.confirm')}
          </Button>
        </>
      }
    >
      <div className={styles.option}>
        <Checkbox
          className={styles.checkbox}
          checked={clearMessages}
          onChange={(event) => setClearMessages(event.target.checked)}
          label={
            <span className={styles.optionLabel}>
              <span className={styles.optionTitle}>{t('runner.startFrom.removeLabel')}</span>
            </span>
          }
        />
      </div>
    </Modal>
  );
};

export default StartFromModal;
