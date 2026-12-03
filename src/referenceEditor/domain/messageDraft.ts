import { groupBeats } from '../../utils/run';
import type { Scenario, ScenarioMessage } from '@shared/types';

export const sameMessage = (a?: ScenarioMessage, b?: ScenarioMessage) => {
  const content = (message?: ScenarioMessage) => {
    if (!message) return null;
    const { displayed, bypassed, ...authored } = message;
    return authored;
  };
  return JSON.stringify(content(a)) === JSON.stringify(content(b));
};

export const sameScenario = (a: Scenario | null, b: Scenario | null) => {
  const authored = (scenario: Scenario | null) => scenario && ({ ...scenario,
    messages: scenario.messages.map(({ displayed, bypassed, ...message }) => message),
    history: scenario.history?.map(({ displayed, bypassed, ...message }) => message),
  });
  return JSON.stringify(authored(a)) === JSON.stringify(authored(b));
};

export const preloadedKey = (id: number | string) => `preloaded:${typeof id}:${id}`;
export const messageCollection = (id: number | string): 'messages' | 'history' => typeof id === 'string' && /^preloaded:(number|string):/.test(id) ? 'history' : 'messages';
export const editableKey = (collection: 'messages' | 'history', id: number | string) => collection === 'history' ? preloadedKey(id) : id;
export const editableIndex = (scenario: Scenario, id: number | string) => (scenario[messageCollection(id)] ?? []).findIndex(m => editableKey(messageCollection(id), m.id!) === id);
export const editableMessage = (scenario: Scenario | null, id: number | string | null) => scenario && id != null ? (scenario[messageCollection(id)] ?? []).find(m => editableKey(messageCollection(id), m.id!) === id) : undefined;

export const messageBlock = (scenario: Scenario | null, id: number | string) => {
  if (!scenario) return [];
  const collection = messageCollection(id);
  const messages = scenario[collection] ?? [];
  const block = groupBeats(messages).find(beat => editableKey(collection, beat.messages[0]?.id!) === id);
  return block?.messages ?? messages.filter(message => editableKey(collection, message.id!) === id);
};
export const messageIsDirty = (draft: Scenario | null, saved: Scenario | null, id: number | string) => {
  const current = messageBlock(draft, id), previous = messageBlock(saved, id);
  return current.length !== previous.length || current.some((message, index) => !sameMessage(message, previous[index]));
};

/** Save only this card, retaining all other saved content and current playback flags. */
export function mergeMessageSave(live: Scenario, draft: Scenario, id: number | string): Scenario {
  const collection = messageCollection(id);
  const message = editableMessage(draft, id);
  if (!message) throw new Error('This message is no longer in the demo.');
  const next = structuredClone(live);
  const destination = next[collection] ?? (next[collection] = []);
  const source = draft[collection] ?? [];
  const at = editableIndex(next, id);
  const saved = messageBlock(draft, id).map(item => {
    const current = (live[collection] ?? []).find(m => m.id === item.id);
    return { ...structuredClone(item), displayed: current?.displayed ?? false, bypassed: current?.bypassed ?? false };
  });
  if (at >= 0) destination.splice(at, messageBlock(live, id).length, ...saved);
  else {
    const draftIndex = editableIndex(draft, id);
    const before = source.slice(0, draftIndex).reverse().find(m => destination.some(item => item.id === m.id));
    const insertion = before ? destination.findIndex(m => m.id === before.id) + 1 : 0;
    destination.splice(insertion, 0, ...saved);
  }
  const channel = message.channel;
  if (channel && draft.metadata.channels?.[channel] && !next.metadata.channels?.[channel]) {
    next.metadata.channels = { ...next.metadata.channels, [channel]: draft.metadata.channels[channel] };
  }
  return next;
}

/** Reorder saved messages without committing draft content, additions, or deletions. */
export function mergeOrderSave(live: Scenario, draft: Scenario): Scenario {
  const next = structuredClone(live);
  const draftIds = new Set(draft.messages.map(m => m.id));
  const savedById = new Map(live.messages.map(m => [m.id, m]));
  const ordered = draft.messages.filter(m => savedById.has(m.id)).map(m => savedById.get(m.id)!);
  let cursor = 0;
  next.messages = next.messages.map(m => draftIds.has(m.id) ? structuredClone(ordered[cursor++]!) : m);
  return next;
}
