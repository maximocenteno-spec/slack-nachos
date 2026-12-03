import { groupThreadEntries, type ThreadEntry } from '../../utils/threadGroups';
import ThreadGroup from './MessageCard/ThreadGroup';
import { useTranslation } from 'react-i18next';
import type { TimelineEntry, TimelineGroup } from '../../utils/timeline';
import Accordion from '../common/Accordion/Accordion';
import ChainRun from './ChainRun/ChainRun';
import MessageCard from './MessageCard/MessageCard';
import TimelineAllSent from './TimelineAllSent';
import { groupHasBeat } from './timelineView';
import styles from './Timeline.classes';

export interface DefaultTimelineProps {
  historyGroups: TimelineGroup[];
  groups: TimelineGroup[];
  activePreview: number | null;
  previewRequest: number;
  /** `-1` when every beat has been sent. */
  currentBeat: number;
}

const renderEntry = (entry: TimelineEntry | ThreadEntry, previewBeat: number | null) => {
  switch (entry.kind) {
    case 'thread-group':
      return <ThreadGroup key={entry.beat} rows={entry.rows} previewBeat={previewBeat} />;
    case 'chain':
      return <ChainRun key={entry.beat} chain={entry} previewBeat={previewBeat} />;
    case 'row':
      return <MessageCard key={entry.beat} row={entry} previewed={entry.beat === previewBeat} />;
    default:
      return null;
  }
};

const DefaultTimeline = ({
  historyGroups,
  groups,
  activePreview,
  previewRequest,
  currentBeat,
}: DefaultTimelineProps) => {
  const { t } = useTranslation();

  return (
    <>
      {historyGroups.map((group) => (
        <Accordion
          key={`history-${group.beat}`}
          title={group.label || t('timeline.defaultChannel')}
          meta={t('timeline.messages', { count: group.count })}
        >
          <ul className={styles.entries}>
            {groupThreadEntries(group.entries).map((entry) => renderEntry(entry, null))}
          </ul>
        </Accordion>
      ))}

      {groups.map((group) => {
        const openForPreview = activePreview !== null && groupHasBeat(group, activePreview);
        return (
          <Accordion
            key={group.beat}
            title={group.label || t('timeline.defaultChannel')}
            meta={t('timeline.messages', { count: group.count })}
            openSignal={openForPreview ? previewRequest : undefined}
          >
            <ul className={styles.entries}>
              {groupThreadEntries(group.entries).map((entry) => renderEntry(entry, activePreview))}
            </ul>
          </Accordion>
        );
      })}

      {currentBeat === -1 && <TimelineAllSent />}
    </>
  );
};

export default DefaultTimeline;
