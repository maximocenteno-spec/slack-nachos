import { useMemo, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import Icon from "../../common/Icon/Icon";
import { senderDisplayName } from "../../../utils/senderDisplay";
import { messageUpdates } from "../../../utils/messageUpdates";
import { MessageUpdatesList } from "./MessageUpdates";
import { useTranslation } from "react-i18next";
import classNames from "classnames";
import { useRunStore } from "../../../stores/runStore";
import { useScenarioStore } from "../../../stores/scenarioStore";
import { useShellStore } from "../../../stores/shellStore";
import type { TimelineRow as TimelineRowData } from "../../../utils/timeline";
import TimelineRow from "../TimelineRow/TimelineRow";
import {
  getMessageCardHighlights,
  isRowSendingNow,
  type TimelineRowEmphasis,
} from "../timelineView";
import styles from "./MessageCard.classes";

export interface MessageCardProps {
  threadGrouped?: boolean;
  row: TimelineRowData;
  currentRef?: RefObject<HTMLLIElement | null>;
  /** Set when this step waits on a click the chain header does not already name. */
  followUp?: string | null;
  previewed?: boolean;
  /** Presenter Mode emphasis for CURRENT / NEXT cards. */
  emphasis?: TimelineRowEmphasis | null;
  /** Show the channel key beside the persona (Presenter Mode). */
  showChannel?: boolean;
}

const MessageCard = ({
  row,
  threadGrouped = false,
  currentRef,
  followUp = null,
  previewed = false,
  emphasis = null,
  showChannel = false,
}: MessageCardProps) => {
  const { t } = useTranslation();
  const scenario = useScenarioStore(state => state.scenario);
  const filename = scenario?.filename ?? null;
  const threadReply = row.message.replyTo != null;
  const parent = (row.history ? scenario?.history ?? [] : [...(scenario?.messages ?? []), ...(scenario?.history ?? [])]).find(message => message.id === row.message.replyTo);
  const parentSender = parent ? senderDisplayName(parent.username || parent.user || 'Message', scenario?.metadata.userNames, parent.user ? scenario?.metadata.personaTypes?.[parent.user] : undefined) : null;
  const updates = useMemo(() => row.history ? null : messageUpdates(scenario?.messages ?? [], row.message), [scenario, row.message, row.history]);
  const holdStepId = useRunStore((state) => state.hold?.stepId ?? null);
  const executing = useRunStore(
    (state) => state.pending !== null || state.hold !== null,
  );
  const sendingNowId = useRunStore((state) => state.sendingNowId);
  const setPreview = useRunStore((state) => state.setPreview);
  const presenterMode = useShellStore((state) => state.presenterMode);

  const sendingNow = isRowSendingNow(row.message.id, sendingNowId);
  const {
    isWaiting,
    highlightAsCurrent,
    highlightAsNext,
    highlightAsSkipped,
    highlightAsPreviewed,
    isPresenterCurrent,
  } = getMessageCardHighlights(row, holdStepId, emphasis, previewed);
  const selectable = !presenterMode && !executing && !row.history;

  const cardClassName = classNames(
    styles.card,
    "slack-message",
    isWaiting && styles.waiting,
    highlightAsCurrent && styles.next,
    highlightAsNext && styles.upcomingNext,
    highlightAsSkipped && styles.skipped,
    highlightAsPreviewed && styles.previewed,
    isPresenterCurrent && styles.presenterCurrent,
    sendingNow && styles.sending,
    selectable && styles.selectable,
    row.history && styles.history,
  );

  const select = () => {
    if (!selectable) return;
    if (previewed) setPreview(null, null);
    else setPreview(row.beat, filename, "select");
  };

  const onClick = (event: MouseEvent<HTMLLIElement>) => {
    // Nested controls (Send now) stopPropagation; ignore other interactive targets.
    if ((event.target as HTMLElement).closest("button, a, input, summary, details")) return;
    select();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLLIElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    select();
  };

  const messageContent = <>
    <TimelineRow
        row={row}
        updates={updates}
        selected={previewed}
        followUp={followUp}
        emphasis={emphasis}
        showChannel={showChannel}
      />
      {updates && <MessageUpdatesList updates={updates} active={highlightAsCurrent || isWaiting || sendingNow} />}
  </>;

  return (
    <li
      ref={currentRef}
      className={cardClassName}
      data-beat={row.history ? undefined : row.beat}
      data-playback={
        isWaiting
          ? "waiting"
          : sendingNow
            ? "sending"
            : highlightAsCurrent || isPresenterCurrent
              ? "next"
              : row.state
      }
      data-selected={previewed || undefined}
      data-thread-reply={threadReply && !threadGrouped || undefined}
      data-current-step={!row.history && (highlightAsCurrent || isWaiting || sendingNow) || undefined}
      aria-current={!row.history && (highlightAsCurrent || isWaiting || sendingNow) ? "step" : undefined}
      data-history={row.history || undefined}
      data-typed-live={!!row.message.skip && !row.message.disabled && !row.history && !row.message.displayed || undefined}
      role={selectable ? "button" : undefined}
      tabIndex={selectable ? 0 : undefined}
      aria-pressed={selectable ? previewed : undefined}
      aria-label={
        selectable
          ? t("timeline.previewMessage", { beat: row.displayNumber })
          : undefined
      }
      onClick={selectable ? onClick : undefined}
      onKeyDown={selectable ? onKeyDown : undefined}
    >
      {threadReply && !threadGrouped && <div className="thread-reply-context">
        <span className="thread-reply-icon"><Icon name="reply" size="sm" /></span>
        <div><span className="thread-reply-parent">{parentSender ? `Reply to ${parentSender}` : 'Reply in an existing Slack thread'}{row.replyDisplayNumber != null && <span> · Message {row.replyDisplayNumber}</span>}</span>
        </div>
      </div>}
      {threadReply && !threadGrouped ? <div className="thread-reply-message">{messageContent}</div> : messageContent}
    </li>
  );
};

export default MessageCard;
