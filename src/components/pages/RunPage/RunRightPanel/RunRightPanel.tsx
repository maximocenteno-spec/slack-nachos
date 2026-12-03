import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRunStore } from '../../../../stores/runStore';
import { useScenarioStore } from '../../../../stores/scenarioStore';
import { isHistoryMissing } from '../../../../utils/history';
import TabPanel from '../../../common/TabPanel/TabPanel';
import ExecutionLog from './ExecutionLog/ExecutionLog';
import MessagePreview from './MessagePreview/MessagePreview';
import WorkspacePanel from './WorkspacePanel/WorkspacePanel';
import styles from './RunRightPanel.classes';
import './developerInspector.css';

const PREVIEW_TAB = 0;
const WORKSPACE_TAB = 1;

/** Survives Presenter Mode, which unmounts this panel. Reset when the scenario file changes. */
let rememberedFile: string | null = null;
let rememberedTab = PREVIEW_TAB;

const RunRightPanel = () => {
  const { t } = useTranslation();
  const filename = useScenarioStore((state) => state.scenario?.filename ?? null);
  const history = useScenarioStore((state) => state.scenario?.history);
  const [activeIndex, setActiveIndex] = useState(rememberedTab);
  const [scenarioFile, setScenarioFile] = useState(rememberedFile);
  const previewBeat = useRunStore((state) => state.previewBeat);
  const previewRequest = useRunStore((state) => state.previewRequest);
  const [seenPreviewRequest, setSeenPreviewRequest] = useState(previewRequest);

  const scenarioChanged = filename != null && filename !== scenarioFile;
  const openWorkspace = scenarioChanged && isHistoryMissing(history);

  if (scenarioChanged && filename) {
    setScenarioFile(filename);
    if (openWorkspace) setActiveIndex(WORKSPACE_TAB);
  }

  if (previewRequest !== seenPreviewRequest) {
    setSeenPreviewRequest(previewRequest);
    if (previewBeat !== null && !openWorkspace) setActiveIndex(PREVIEW_TAB);
  }

  useEffect(() => {
    rememberedFile = scenarioFile;
    rememberedTab = activeIndex;
  }, [scenarioFile, activeIndex]);

  const heading = [t('inspector.tabs.preview'), t('inspector.tabs.workspace'), t('inspector.tabs.log')][activeIndex] ?? t('inspector.tabs.preview');
  const description = [
    'Audience view · Selected or next message',
    'History setup and workspace maintenance',
    'Recent activity from this demo run',
  ][activeIndex];

  return (
    <section className="developer-inspector" aria-label="Developer details">
      <header className="developer-inspector-heading"><h2>{heading}</h2><p>{description}</p></header>
    <TabPanel
      className={`${styles.tabs} inspector-tabs`}
      ariaLabel={t('inspector.tabsLabel')}
      activeIndex={activeIndex}
      onChange={setActiveIndex}
      tabs={[
        { label: t('inspector.shortTabs.preview'), content: <MessagePreview /> },
        {
          label: t('inspector.shortTabs.workspace'),
          content: <WorkspacePanel />,
        },
        { label: t('inspector.shortTabs.log'), content: <ExecutionLog /> },
      ]}
    />
    </section>
  );
};

export default RunRightPanel;
