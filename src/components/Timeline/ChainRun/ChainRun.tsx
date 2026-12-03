import { groupThreadEntries } from '../../../utils/threadGroups';
import ThreadGroup from '../MessageCard/ThreadGroup';
import type { RefObject } from 'react';
import { getRowEmphasis } from '../timelineView';
import { useTranslation } from 'react-i18next';
import type { ChainRun as ChainRunData, TimelineRow } from '../../../utils/timeline';
import Icon from '../../common/Icon/Icon';
import MessageCard from '../MessageCard/MessageCard';
import { chainFollowUp, triggerLabel } from '../TimelineRow/rowContent';
import styles from './ChainRun.classes';

export interface ChainRunProps {
  chain: ChainRunData;
  previewBeat?: number | null;
  presenter?: boolean;
  nextBeat?: number | null;
  currentRef?: RefObject<HTMLLIElement | null>;
}

const ChainRun = ({ chain, previewBeat = null, presenter = false, nextBeat = null, currentRef }: ChainRunProps) => {
  const { t } = useTranslation();
  const firstRow = chain.entries.find((entry): entry is TimelineRow => entry.kind === 'row');
  const opening = triggerLabel(firstRow?.trigger ?? null, t);
  const count = chain.entries.filter(entry => entry.kind === 'row').length;
  const groupLabel = t('timeline.chainedCount', { count });

  return (
    <li className={`${styles.root} linked-message-group`}>
      <p className={`${styles.notice} linked-message-heading`}>
        <span className="linked-message-icon">
          <Icon name="paperclip" size="sm" />
        </span>
        <span className={styles.noticeLabel}>{groupLabel}</span>
        <span className={`${styles.noticeDetail} linked-message-trigger`}>{opening.replace(/^auto-fires/, 'Automatically')}</span>
      </p>
      <ul className={`${styles.entries} linked-message-entries`} aria-label={groupLabel}>
        {groupThreadEntries(chain.entries).map((entry) => {
          if (entry.kind === 'thread-group') return <ThreadGroup key={entry.beat} rows={entry.rows} presenter={presenter} nextBeat={nextBeat} currentRef={currentRef} previewBeat={previewBeat} followUp={row => chainFollowUp(row.trigger, opening, t)} />;
          if (entry.kind === 'chain') return null;
          if (entry.kind === 'switch') {
            return (
              <li key={`switch-${entry.beat}`} className={styles.switch}>
                {entry.label}
              </li>
            );
          }

          return (
            <MessageCard
              key={entry.beat}
              row={entry}
              currentRef={entry.state === "next" ? currentRef : undefined}
              emphasis={presenter ? getRowEmphasis(entry, nextBeat) : null}
              followUp={chainFollowUp(entry.trigger, opening, t)}
              previewed={entry.beat === previewBeat}
            />
          );
        })}
      </ul>
    </li>
  );
};

export default ChainRun;
