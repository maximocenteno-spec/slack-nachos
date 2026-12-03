import { preloadedKey } from './messageDraft';
import { senderDisplayName } from '../../utils/senderDisplay';
import type { Scenario } from '@shared/types';

export interface EditPatch {
  path: string[];
  before: unknown;
  after: unknown;
  beforeExists: boolean;
  afterExists: boolean;
}
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const object = (value: any) => value !== null && typeof value === 'object' && !Array.isArray(value);
const messageKey = (id: unknown) => `${typeof id}:${String(id)}`;
const authored = ({ displayed, bypassed, ...message }: any) => message;
export function historySnapshot(scenario: Scenario) {
  return { ...scenario,
    messages: Object.fromEntries(scenario.messages.map(m => [messageKey(m.id), authored(m)])),
    messageOrder: scenario.messages.map(m => messageKey(m.id)),
    history: Object.fromEntries((scenario.history ?? []).map(m => [messageKey(m.id), authored(m)])),
    historyOrder: (scenario.history ?? []).map(m => messageKey(m.id)),
  };
}
export function diffHistory(before: any, after: any, path: string[] = []): EditPatch[] {
  const patches: EditPatch[] = [];
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const from = Object.hasOwn(before, key), to = Object.hasOwn(after, key);
    if (from && to && equal(before[key], after[key])) continue;
    if (from && to && object(before[key]) && object(after[key])) patches.push(...diffHistory(before[key], after[key], [...path, key]));
    else patches.push({ path: [...path, key], before: before[key], after: after[key], beforeExists: from, afterExists: to });
  }
  return patches;
}
const valueAt = (root: any, path: string[]) => {
  let value = root;
  for (const key of path.slice(0, -1)) {
    if (!object(value) || !Object.hasOwn(value, key)) return { exists: false, value: undefined };
    value = value[key];
  }
  const key = path[path.length - 1]!;
  return { exists: object(value) && Object.hasOwn(value, key), value: value?.[key] };
};
/** Return null when a newer edit touched any of the same fields. */
export function undoHistoryPatches(current: Scenario, patches: EditPatch[]): Scenario | null {
  const normalized = historySnapshot(current);
  for (const patch of patches) {
    const actual = valueAt(normalized, patch.path);
    if (actual.exists !== patch.afterExists || !equal(actual.value, patch.after)) return null;
  }
  const next: any = structuredClone(normalized);
  for (const patch of [...patches].reverse()) {
    let parent = next;
    for (const key of patch.path.slice(0, -1)) {
      if (!Object.hasOwn(parent, key)) Object.defineProperty(parent, key, { value: Object.create(null), enumerable: true, writable: true, configurable: true });
      parent = parent[key];
    }
    const key = patch.path[patch.path.length - 1]!;
    if (patch.beforeExists) Object.defineProperty(parent, key, { value: structuredClone(patch.before), enumerable: true, writable: true, configurable: true });
    else delete parent[key];
  }
  const restore = (collection: 'messages' | 'history', order: string[]) => {
    const flags = new Map((current[collection] ?? []).map(m => [messageKey(m.id), m]));
    return order.filter(key => next[collection][key]).map(key => ({ ...next[collection][key],
      displayed: flags.get(key)?.displayed ?? false, bypassed: flags.get(key)?.bypassed ?? false,
    }));
  };
  next.messages = restore('messages', next.messageOrder);
  next.history = restore('history', next.historyOrder);
  delete next.messageOrder; delete next.historyOrder;
  return next;
}

export const historyFieldLabel = (path: string[]) => {
  const key = path[path.length - 1];
  if (path[0] === 'messageOrder') return 'Message order';
  if (path[0] === 'historyOrder') return 'Preloaded message order';
  if (path[0] === 'metadata' && path[1] === 'channels') return 'Channel';
  return ({ text: 'Text', user: 'Sender', channel: 'Channel', delay: 'Delay', skip: 'Typed live', disabled: 'Disabled', sendAutomatically: 'Automatic sending', name: 'Demo name', replyTo: 'Reply', isHistory: 'Preloaded message' } as Record<string, string>)[key ?? ''] ?? 'Message settings';
};
export const historyScope = (patches: EditPatch[], before: Scenario, after: Scenario) => {
  const keys = new Set(patches.filter(p => ['messages','history'].includes(p.path[0] ?? '')).map(p => JSON.stringify(p.path.slice(0, 2))));
  if (keys.size === 1) {
    const [collection, key] = JSON.parse([...keys][0]!) as ['messages' | 'history', string];
    const message = [...(after[collection] ?? []), ...(before[collection] ?? [])].find(m => messageKey(m.id) === key);
    const sender = senderDisplayName(message?.username || message?.user || 'Message', after.metadata.userNames, message?.user ? after.metadata.personaTypes?.[message.user] : undefined);
    const channel = message?.channelLookup?.name || message?.channel || message?.targetCodeChannel;
    return { label: channel ? `${sender} · #${channel.replace(/^#/, '')}` : sender, messageId: message?.id == null ? undefined : collection === 'history' ? preloadedKey(message.id) : message.id };
  }
  return { label: patches.every(p => ['messageOrder', 'historyOrder'].includes(p.path[0] ?? '')) ? 'Message order' : 'Demo', messageId: undefined };
};

export interface OrderChange { key: string; label: string; before: number; after: number; }
/** Capture displayed positions at edit time, so later reorders do not rewrite the log. */
export function historyOrderChanges(patches: EditPatch[], before: Scenario, after: Scenario): OrderChange[] {
  const changes: OrderChange[] = [];
  const messages = [...after.messages, ...(after.history ?? []), ...before.messages, ...(before.history ?? [])];
  for (const patch of patches) {
    if (!['messageOrder', 'historyOrder'].includes(patch.path[0] ?? '') || !Array.isArray(patch.before) || !Array.isArray(patch.after)) continue;
    const visible = (keys: string[]) => keys.filter(key => messages.find(message => messageKey(message.id) === key)?.type !== 'onboarding_advance');
    const previous = new Map(visible(patch.before).map((key: string, index: number) => [key, index + 1]));
    visible(patch.after).forEach((key: string, index: number) => {
      const from = previous.get(key);
      if (from === undefined || from === index + 1) return;
      const message = messages.find(m => messageKey(m.id) === key);
      const sender = senderDisplayName(message?.username || message?.user || 'Message', after.metadata.userNames, message?.user ? after.metadata.personaTypes?.[message.user] : undefined);
      const channel = message?.channelLookup?.name || message?.channel || message?.targetCodeChannel;
      changes.push({ key: `${patch.path[0]}:${key}`, label: channel ? `${sender} · #${channel.replace(/^#/, '')}` : sender, before: from, after: index + 1 });
    });
  }
  return changes;
}
