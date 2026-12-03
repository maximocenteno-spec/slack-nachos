import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ScenarioMessage } from '@shared/types';
import Button from '../../../../common/buttons/Button/Button';
import Modal from '../../../../common/Modal/Modal';
import { workspaceService } from '../../../../../services/workspaceService';
import type { SlackNames } from '../../../../../utils/slackNames';
import { InlineMrkdwn } from '../MessagePreview/MessageBody/Mrkdwn';
import styles from './workspaceModals.classes';

export interface SetupHistoryModalProps {
  open: boolean;
  messages: ScenarioMessage[];
  names: SlackNames;
  onClose: () => void;
  onResult: (ok: boolean, message: string) => void;
}

const SetupHistoryModal = ({
  open,
  messages,
  names,
  onClose,
  onResult,
}: SetupHistoryModalProps) => {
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
      await workspaceService.setupHistory();
      onResult(true, '');
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(t('workspace.setup.errorDetail', { message }));
      onResult(false, t('workspace.setup.error'));
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={t('workspace.setup.title')}
      description={t('workspace.setup.description')}
      closeDisabled={pending}
      footer={
        <>
          <Button variant="outlined" disabled={pending} onClick={close}>
            {t('workspace.cancel')}
          </Button>
          <Button disabled={pending} onClick={() => void confirm()}>
            {pending ? t('workspace.setup.seeding') : t('workspace.setup.confirm')}
          </Button>
        </>
      }
    >
      {messages.length === 0 ? (
        <p className={styles.empty}>{t('workspace.setup.empty')}</p>
      ) : (
        <ol className={styles.list}>
          {messages.map((message, index) => {
            const user = message.user ?? t('workspace.setup.unknownUser');
            return (
              <li key={message.id ?? index} className={styles.item}>
                <span className={styles.user}>{user}</span>
                <span className={styles.text}>
                  {message.text?.trim() ? (
                    <InlineMrkdwn text={message.text} names={names} />
                  ) : (
                    t('workspace.setup.noText')
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {error ? <p className={styles.error}>{error}</p> : null}
    </Modal>
  );
};

export default SetupHistoryModal;
