import { useEffect, useState } from 'react';
import type { MessageUpdateProgress } from '../../../utils/messageUpdates';
import Icon from '../../common/Icon/Icon';

export function MessageUpdatesBadge({ updates }: { updates: MessageUpdateProgress }) {
  return <span className="message-update-badge" title="Updates the same Slack message" aria-label={`Update ${updates.current} of ${updates.total}. Updates the same Slack message.${updates.complete ? ' Complete.' : ''}`}>
    <Icon name="reset" size="sm" />Update {updates.current} of {updates.total}
  </span>;
}

export function MessageUpdatesList({ updates, active = false }: { updates: MessageUpdateProgress; active?: boolean }) {
  const [open, setOpen] = useState(active);
  // Open when this message becomes current; leave manual toggling available.
  useEffect(() => { if (active) setOpen(true); }, [active]);
  return <details className="message-updates" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><Icon name="reset" size="sm" /><span>{updates.total} updates to this message</span><Icon name="chevron-down" size="sm" /></summary>
    <div className="message-updates-body">
      <p>Each update changes the same Slack message.</p>
      <ol>
        {updates.parts.map(part => <li key={part.number} data-update-state={part.state} aria-current={part.state === 'current' ? 'step' : undefined}>
          <span className="message-update-number" aria-hidden="true">{part.state === 'done' ? <Icon name="check" size="sm" /> : part.number}</span>
          <div className="message-update-copy"><div className="message-update-heading"><strong>{part.title}</strong><span>{part.state === 'done' ? 'Done' : part.state === 'current' ? 'Current' : 'Upcoming'}</span></div>
            {part.state !== 'done' && <small>{part.number === 1 ? 'Send message' : 'Click to advance'}</small>}
            {part.automatic.length > 0 && <ul className="message-automatic-updates">{part.automatic.map((title, index) => <li key={index}><span>Automatic</span>{title}</li>)}</ul>}
          </div>
        </li>)}
      </ol>
    </div>
  </details>;
}
