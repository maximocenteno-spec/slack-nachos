import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import Button from '../../../../common/buttons/Button/Button';
import Modal from '../../../../common/Modal/Modal';
import { workspaceService } from '../../../../../services/workspaceService';
import styles from './workspaceModals.classes';

export interface CleanDemoModalProps {
  open: boolean;
  messageCount: number;
  onClose: () => void;
  onResult: (ok: boolean, message: string) => void;
}

const CleanDemoModal = ({ open, messageCount, onClose, onResult }: CleanDemoModalProps) => {
  const { t } = useTranslation();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (pending) return;
    setError(null);
    onClose();
  };

  const confirm = async () => {
    setPending(true);
    setError(null);
    try {
      const { deleted } = await workspaceService.cleanDemoContent();
      onResult(true, t('workspace.clean.success', { deleted }));
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(t('workspace.clean.errorDetail', { message }));
      onResult(false, t('workspace.clean.error'));
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={t('workspace.clean.title')}
      size="sm"
      closeDisabled={pending}
      footer={
        <>
          <Button variant="outlined" disabled={pending} onClick={close}>
            {t('workspace.cancel')}
          </Button>
          <Button color="teal" disabled={pending} onClick={() => void confirm()}>
            {pending ? t('workspace.clean.working') : t('workspace.clean.confirm')}
          </Button>
        </>
      }
    >
      <p className={styles.copy}>
        <Trans
          i18nKey="workspace.clean.body"
          values={{ count: messageCount }}
          components={{ strong: <strong /> }}
        />
      </p>
      {error ? <p className={styles.error}>{error}</p> : null}
    </Modal>
  );
};

export default CleanDemoModal;
