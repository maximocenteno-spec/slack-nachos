import { groupThreadEntries } from '../../utils/threadGroups';
import ThreadGroup from './MessageCard/ThreadGroup';
import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import classNames from "classnames";
import type {
  PresenterBuckets,
  TimelineRow as TimelineRowData,
  TimelineGroup,
} from "../../utils/timeline";
import { sliceTimelineGroups } from "../../utils/timeline";
import ChainRun from "./ChainRun/ChainRun";
import Accordion from "../common/Accordion/Accordion";
import MessageCard from "./MessageCard/MessageCard";
import TimelineAllSent from "./TimelineAllSent";
import { getDoneAccordionTitle, getRowEmphasis, groupHasBeat } from "./timelineView";
import styles from "./Timeline.classes";

export interface PresenterTimelineProps {
  buckets: PresenterBuckets;
  groups: TimelineGroup[];
  currentRef: RefObject<HTMLLIElement | null>;
}

const PresenterRows = ({
  rows, groups: sourceGroups, nextBeat, className, currentRef,
}: {
  rows: TimelineRowData[];
  groups: TimelineGroup[];
  nextBeat: number | null;
  className?: string;
  currentRef?: RefObject<HTMLLIElement | null>;
}) => {
  const { t } = useTranslation();
  const groups = sliceTimelineGroups(sourceGroups, rows);
  const currentBeat = rows.find(row => row.state === "next")?.beat;
  return (
    <div className={classNames("presenter-channel-groups", className)}>
      {groups.map(group => {
        const current = currentBeat !== undefined && groupHasBeat(group, currentBeat);
        return (
          <Accordion key={group.beat} title={group.label || t("timeline.defaultChannel")}
            meta={t("timeline.messages", { count: group.count })}
            openSignal={current ? currentBeat : undefined}>
            <ul className={styles.entries}>
              {groupThreadEntries(group.entries).map(entry => entry.kind === 'thread-group' ? (
                <ThreadGroup key={entry.beat} rows={entry.rows} presenter nextBeat={nextBeat} currentRef={currentRef} />
              ) : entry.kind === 'chain' ? (
                <ChainRun key={entry.beat} chain={entry} presenter nextBeat={nextBeat} currentRef={currentRef} />
              ) : entry.kind === 'row' ? (
                <MessageCard key={entry.beat} row={entry} showChannel={false}
                  currentRef={entry.state === "next" ? currentRef : undefined}
                  emphasis={getRowEmphasis(entry, nextBeat)} />
              ) : null)}
            </ul>
          </Accordion>
        );
      })}
    </div>
  );
};

const PresenterTimeline = ({ buckets, groups, currentRef }: PresenterTimelineProps) => {
  const { t } = useTranslation();
  const hasDoneRows = buckets.done.length > 0;
  const remainingRows = [
    ...(buckets.current ? [buckets.current] : []),
    ...buckets.upcoming,
    ...buckets.more,
  ];

  return (
    <>
      {hasDoneRows && (
        <Accordion title={getDoneAccordionTitle(buckets, t)}>
          <PresenterRows
            rows={buckets.done}
            groups={groups}
            nextBeat={null}
            className={styles.doneRows}
          />
        </Accordion>
      )}

      {remainingRows.length > 0 ? (
        <PresenterRows
          rows={remainingRows}
          groups={groups}
          nextBeat={buckets.nextBeat}
          currentRef={currentRef}
        />
      ) : (
        buckets.finished && <TimelineAllSent />
      )}

    </>
  );
};

export default PresenterTimeline;
