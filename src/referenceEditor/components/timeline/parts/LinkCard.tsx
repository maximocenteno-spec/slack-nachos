import type { CardSpec, ScenarioMessage } from '@shared/types';
import { emojify } from '../../../domain/format';

/**
 * The file/link card (`msgObj.card`) as a likeness of Slack's native unfurl.
 *
 * `card.subtitle`, `card.context` and `card.buttonText` are ignored on purpose:
 * the server posts a bare `<url|title>` and lets Slack unfurl it, so showing more
 * here would promise something the demo never delivers.
 */
export function LinkCard({ card }: { card: CardSpec }) {
  let host = '';
  if (card.url) {
    try {
      host = new URL(card.url).hostname;
    } catch {
      host = '';
    }
  }

  return (
    <div className="msg-card">
      <span className="msg-card-icon">{card.icon ? emojify(card.icon) : '🔗'}</span>
      <span className="msg-card-text">
        <span className="msg-card-title">{card.title || host || 'Open link'}</span>
        {card.url ? <span className="msg-card-url">{card.url}</span> : null}
      </span>
    </div>
  );
}

/** Slack reactions as chips, grouped by emoji in first-seen order. */
export function Reactions({ step }: { step: ScenarioMessage }) {
  const reactions = step.reactions;
  if (!Array.isArray(reactions) || !reactions.length) return null;

  const order: string[] = [];
  const counts: Record<string, number> = {};
  for (const reaction of reactions) {
    if (!reaction?.emoji) continue;
    if (counts[reaction.emoji] == null) {
      counts[reaction.emoji] = 0;
      order.push(reaction.emoji);
    }
    counts[reaction.emoji]!++;
  }
  if (!order.length) return null;

  return (
    <div className="msg-reactions">
      {order.map((name) => (
        <span key={name} className="msg-reaction" title={`:${name}:`}>
          {/* Reaction emoji are stored bare ("raised_hands"); wrap in colons so the
              shortcode map can resolve them, and fall back to the raw code. */}
          <span className="msg-reaction-emoji">{emojify(`:${name}:`)}</span>
          <span className="msg-reaction-count">{counts[name]}</span>
        </span>
      ))}
    </div>
  );
}
