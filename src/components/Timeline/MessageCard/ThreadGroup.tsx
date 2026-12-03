import type { RefObject, ReactNode } from 'react';
import type { TimelineRow } from '../../../utils/timeline';
import { useScenarioStore } from '../../../stores/scenarioStore';
import { senderDisplayName } from '../../../utils/senderDisplay';
import { getRowEmphasis } from '../timelineView';
import Icon from '../../common/Icon/Icon';
import MessageCard from './MessageCard';

export default function ThreadGroup({ rows, previewBeat = null, presenter = false, nextBeat = null, currentRef, followUp, renderRow }: {
  rows: TimelineRow[]; previewBeat?: number | null; presenter?: boolean; nextBeat?: number | null;
  currentRef?: RefObject<HTMLLIElement | null>; followUp?: (row: TimelineRow) => string | null; renderRow?: (row: TimelineRow) => ReactNode;
}) {
  const scenario = useScenarioStore(s => s.scenario);
  const first = rows[0];
  if (!first) return null;
  const parent = (first.history ? scenario?.history ?? [] : [...(scenario?.messages ?? []), ...(scenario?.history ?? [])]).find(m => m.id === first.message.replyTo);
  const sender = parent ? senderDisplayName(parent.username || parent.user || 'Message', scenario?.metadata.userNames, parent.user ? scenario?.metadata.personaTypes?.[parent.user] : undefined) : null;
  return <li className="thread-message-group">
    <div className="thread-message-group-heading"><span className="thread-reply-icon"><Icon name="reply" size="sm" /></span>
      <strong>{rows.length === 1 ? 'Thread reply' : `${rows.length} thread replies`}</strong>
      <span>{sender ? `Reply to ${sender}` : 'Reply in an existing Slack thread'}{first.replyDisplayNumber != null ? ` · Message ${first.replyDisplayNumber}` : ''}</span>
    </div>
    <ul className="thread-message-group-entries" aria-label="Messages in this Slack thread">{rows.map(row => renderRow ? renderRow(row) : <MessageCard key={row.beat} row={row} threadGrouped
      previewed={row.beat === previewBeat} currentRef={row.state === 'next' ? currentRef : undefined}
      emphasis={presenter ? getRowEmphasis(row, nextBeat) : null} followUp={followUp?.(row)} />)}</ul>
  </li>;
}
