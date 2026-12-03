import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import Banner from '../../../../common/Banner/Banner';
import Button from '../../../../common/buttons/Button/Button';
import { downloadConfig } from '../../../../../api/scenarioApi';
import { useRunStore } from '../../../../../stores/runStore';
import { useScenarioStore } from '../../../../../stores/scenarioStore';
import { saveJsonFile } from '../../../../../utils/download';
import { isHistoryMissing, isHistoryReady } from '../../../../../utils/history';
import { buildSlackNames } from '../../../../../utils/slackNames';
import FullWipeModal from '../modals/FullWipeModal';
import SetupHistoryModal from '../modals/SetupHistoryModal';
import styles from './WorkspacePanel.classes';
import WorkspaceInfo from './WorkspaceInfo';

type Feedback = { tone: 'success' | 'error'; message: string };

const FEEDBACK_VISIBLE_MS = 3000;

/**
 * Slack workspace inspector surface. Setup history / Full wipe
 * open confirmation modals, then call the Nest cleanup/setup APIs.
 *
 * Title is a placeholder until a workspace-name API exists. Connection status
 * and workspace id are omitted for the same reason.
 */
const WorkspacePanel = () => {
  const { t } = useTranslation();
  const scenario = useScenarioStore((state) => state.scenario);
  const mentionNames = useScenarioStore((state) => state.mentionNames);
  const slackNames = buildSlackNames(mentionNames, scenario?.metadata.channels);
  const runPending = useRunStore((state) => state.pending !== null);

  const [setupOpen, setSetupOpen] = useState(false);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const historyMessages = scenario?.history ?? [];
  const historyMissing = isHistoryMissing(scenario?.history);
  const historyReady = isHistoryReady(scenario?.history);

  const onResult = (ok: boolean, message: string) => {
    setFeedback({ tone: ok ? 'success' : 'error', message });
  };

  const onDownloadConfig = async () => {
    setFeedback(null);
    try {
      const data = await downloadConfig();
      saveJsonFile(scenario?.filename ?? 'scenario.json', data);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setFeedback({ tone: 'error', message: t('config.downloadError', { message }) });
    }
  };

  useEffect(() => {
    if (feedback?.tone !== 'success') return;
    const timeout = window.setTimeout(() => setFeedback(null), FEEDBACK_VISIBLE_MS);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  const feedbackClassName = feedback
    ? classNames(
        styles.feedback,
        feedback.tone === 'success' ? styles.feedbackSuccess : styles.feedbackError,
      )
    : undefined;

  return (
    <section className={styles.root} aria-label={t('workspace.panelLabel')}>
      <header className={styles.head}>
        <img
          className={styles.logo}
          src="/logo/slack-mark.svg"
          alt=""
          width={32}
          height={32}
          aria-hidden
        />
        <div className={styles.ident}>
          <h2 className={styles.name}>{t('workspace.placeholderName')}</h2>
        </div>
      </header>

      {feedback ? (
        <p className={feedbackClassName} role="status">
          {feedback.message}
        </p>
      ) : null}

      {historyMissing && (
        <Banner variant="warning" title={t('workspace.setup.missingTitle')}>
          {t('workspace.setup.missingDescription')}
        </Banner>
      )}
      {historyReady && (
        <Banner variant="success" title={t('workspace.setup.readyTitle')}>
          {t('workspace.setup.readyDescription')}
        </Banner>
      )}

      <div className="workspace-action-grid" role="group" aria-label={t('workspace.actionsLabel')}>
        <div className="workspace-seed-action">
          <Button variant="outlined" size="sm" leadingIcon="clock" disabled={runPending || historyReady}
            onClick={() => { setFeedback(null); setSetupOpen(true); }}>
            {historyReady ? t('workspace.setup.ready') : t('workspace.setup.button')}
          </Button>
          <WorkspaceInfo />
        </div>
        <div className="workspace-seed-action">
          <Button variant="outlined" color="danger" size="sm" leadingIcon="trash" disabled={runPending}
            onClick={() => { setFeedback(null); setWipeOpen(true); }}>{t('workspace.wipe.button')}</Button>
          <WorkspaceInfo title="Full wipe">Removes demo messages and seeded history, then resets the timeline to step 1.<span className="workspace-info-quiet-note">For workspace maintenance. To repeat a demo, use Reset run.</span></WorkspaceInfo>
        </div>
      </div>

      <div className={styles.secondaryActions}>
        <Button
          variant="simple"
          size="sm"
          leadingIcon="download"
          disabled={!scenario}
          title={t('config.downloadHint')}
          onClick={() => void onDownloadConfig()}
        >
          {t('config.download')}
        </Button>
      </div>

      <SetupHistoryModal
        open={setupOpen}
        messages={historyMessages}
        names={slackNames}
        onClose={() => setSetupOpen(false)}
        onResult={(ok, message) => setFeedback(ok ? null : { tone: 'error', message })}
      />
      {wipeOpen && <FullWipeModal open onClose={() => setWipeOpen(false)} onResult={onResult} />}
    </section>
  );
};

export default WorkspacePanel;
