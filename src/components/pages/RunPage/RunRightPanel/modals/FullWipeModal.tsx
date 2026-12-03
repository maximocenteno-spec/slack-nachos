import { useId, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import Button from '../../../../common/buttons/Button/Button';
import Input from '../../../../common/Input/Input';
import Modal from '../../../../common/Modal/Modal';
import { workspaceService } from '../../../../../services/workspaceService';
import styles from './workspaceModals.classes';

export interface FullWipeModalProps {
  open: boolean;
  onClose: () => void;
  onResult: (ok: boolean, message: string) => void;
}

const FullWipeModal = ({ open, onClose, onResult }: FullWipeModalProps) => {
  const { t } = useTranslation();
  const inputId = useId();
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const armed = confirmation.trim().toUpperCase() === 'WIPE';

  const close = () => {
    if (pending) return;
    setError(null);
    setConfirmation('');
    onClose();
  };

  const confirm = async () => {
    if (!armed) return;
    setPending(true);
    setError(null);
    try {
      await workspaceService.fullWipe();
      onResult(true, t('workspace.wipe.success'));
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(t('workspace.wipe.errorDetail', { message }));
      onResult(false, t('workspace.wipe.error'));
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={t('workspace.wipe.title')}
      size="sm"
      closeDisabled={pending}
      footer={
        <>
          <Button variant="outlined" disabled={pending} onClick={close}>
            {t('workspace.cancel')}
          </Button>
          <Button
            color="danger"
            disabled={!armed || pending}
            onClick={() => void confirm()}
          >
            {pending ? t('workspace.wipe.working') : t('workspace.wipe.confirm')}
          </Button>
        </>
      }
    >
      <p className={styles.copy}>
        <Trans i18nKey="workspace.wipe.body" components={{ strong: <strong /> }} />
      </p>
      <label className={styles.confirmLabel} htmlFor={inputId}>
        <Trans i18nKey="workspace.wipe.typeLabel" components={{ strong: <strong /> }} />
      </label>
      <Input
        id={inputId}
        data-autofocus
        autoComplete="off"
        placeholder="WIPE"
        value={confirmation}
        disabled={pending}
        onChange={(event) => setConfirmation(event.target.value)}
      />
      {error ? <p className={styles.error}>{error}</p> : null}
    </Modal>
  );
};

export default FullWipeModal;
