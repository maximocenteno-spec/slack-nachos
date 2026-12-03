import { senderDisplayName } from '../../../utils/senderDisplay';
import type { MessageUpdateProgress } from '../../../utils/messageUpdates';
import Badge from '../../common/Badge/Badge';
import { MessageUpdatesBadge } from '../MessageCard/MessageUpdates';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import { runService } from '../../../services/runService';
import { useRunStore } from '../../../stores/runStore';
import { useScenarioStore } from '../../../stores/scenarioStore';
import { buildSlackNames } from '../../../utils/slackNames';
import { messageChannelLabel, type TimelineRow as TimelineRowData } from '../../../utils/timeline';
import Avatar from '../../common/Avatar/Avatar';
import Tooltip from '../../common/Tooltip/Tooltip';
import IconButton from '../../common/buttons/IconButton/IconButton';
import Icon from '../../common/Icon/Icon';
import { InlineMrkdwn } from '../../pages/RunPage/RunRightPanel/MessagePreview/MessageBody/Mrkdwn';
import {
  canSendRowNow,
  isRowCurrent,
  isRowSendingNow,
  isRowWaiting,
  type TimelineRowEmphasis,
} from '../timelineView';
import TimelineBadges from './TimelineBadges';
import { getTimelineBadges } from './getTimelineBadges';
import { rowSummary, rowTitle } from './rowContent';
import styles from './TimelineRow.classes';

export type { TimelineRowEmphasis } from '../timelineView';

export interface TimelineRowProps {
  updates?: MessageUpdateProgress | null;
  row: TimelineRowData;
  /** Why this chained step fires, when that differs from the chain header. */
  followUp?: string | null;
  /** Presenter Mode CURRENT / NEXT markers. */
  emphasis?: TimelineRowEmphasis | null;
  /** Show the channel key beside the persona (Presenter Mode). */
  showChannel?: boolean;
  selected?: boolean;
}

const TimelineRow = ({
  row,
  updates = null,
  followUp = null,
  emphasis = null,
  showChannel = false,
  selected = false,
}: TimelineRowProps) => {
  const { t } = useTranslation();
  const mentionNames = useScenarioStore((state) => state.mentionNames);
  const personaTypes = useScenarioStore((state) => state.personaTypes);
  const scenario = useScenarioStore((state) => state.scenario);
  const messages = useMemo(() => scenario?.messages ?? [], [scenario]);
  const names = buildSlackNames(mentionNames, scenario?.metadata.channels);
  const hold = useRunStore((state) => state.hold);
  const sending = useRunStore((state) => state.pending === 'next');
  const busy = useRunStore((state) => state.pending !== null);
  const sendingNowId = useRunStore((state) => state.sendingNowId);

  const { message, state } = row;
  const typedLive = !!message.skip && !message.disabled && !row.history && !message.displayed;
  const isCurrent = isRowCurrent(state, emphasis);
  const isWaiting = isRowWaiting(message.id, hold?.stepId ?? null);
  const sendingNow = isRowSendingNow(message.id, sendingNowId);
  const title = message.user ? senderDisplayName(message.user, scenario?.metadata.userNames, personaTypes[message.user]) : rowTitle(message, t);
  const channel = showChannel ? messageChannelLabel(message, messages) : '';
  const showChained = row.chained;
  const badges = getTimelineBadges({
    state,
    disabled: message.disabled,
    typedLive,
    role: message.user ? personaTypes[message.user] : undefined,
    expectedHold: row.expectedHold,
    waiting: isWaiting,
    hold,
    sending,
    emphasis,
    sendingNow,
    t,
  });
  const sendNowLabel = sendingNow ? t('timeline.sendingNow') : t('timeline.sendNow');
  const stepClassName = classNames(
    styles.step,
    styles[state],
    isWaiting && styles.waiting,
    sendingNow && styles.sending,
    emphasis === 'current' && styles.emphasisCurrent,
    showChannel && styles.withChannel,
  );

  return (
    <div className={stepClassName} data-current={isCurrent || undefined}>
      <span className={styles.marker}>
        {state === 'sent' ? <Icon name="check" size="sm" /> : row.displayNumber}
      </span>

      <span className={styles.avatarSlot}>
        <Avatar name={title} size="md" />
        {row.history && (
          <span className={styles.history} title={t('timeline.historyHint')}>
            <Icon name="clock" size="sm" />
          </span>
        )}
      </span>

      {channel && <span className={styles.channel}>{channel}</span>}

      <span className={styles.content}>
        <span className={styles.titleLine}>
          <span className={styles.title}>{title}</span>
          <TimelineBadges badges={badges} />
          {updates && <MessageUpdatesBadge updates={updates} />}
          {selected && <span className="message-selection-label"><Icon name="check" size="sm" />Selected</span>}
          {showChained && (
            <span className={`${styles.chained} linked-message-badge`}>
              <Icon name="paperclip" size="sm" />
              {t('timeline.chained')}
            </span>
          )}
          {followUp && <span className={styles.meta}>{followUp}</span>}
          {message.replyTo != null && <Badge className="thread-reply-badge" title="Appears as a reply inside the parent message’s Slack thread."><Icon name="reply" size="sm" />Thread reply</Badge>}
        </span>
        <span className={styles.summary}>
          <span className={styles.summaryText}>
            {message.text ? (
              <InlineMrkdwn text={message.text} names={names} />
            ) : (
              rowSummary(message, t)
            )}
          </span>
        </span>
        {typedLive && <span className="typed-live-instruction">{t('timeline.typedLiveInstruction')}</span>}
      </span>

      <span className={styles.trailing}>
        {message.delay != null && (
          <Tooltip label={t('timeline.delayHint', { seconds: message.delay })}>
            <span className={styles.delay} tabIndex={0}
              aria-label={t('timeline.delayHint', { seconds: message.delay })}>
              {t('timeline.delay', { seconds: message.delay })}
            </span>
          </Tooltip>
        )}
        {canSendRowNow(row) && (
          <IconButton
            icon="send"
            color="secondary"
            label={sendNowLabel}
            size="sm"
            disabled={busy}
            tooltipPlacement="right"
            onClick={(event) => {
              event.stopPropagation();
              void runService.sendNow(message.id!);
            }}
          />
        )}
      </span>
    </div>
  );
};

export default TimelineRow;
