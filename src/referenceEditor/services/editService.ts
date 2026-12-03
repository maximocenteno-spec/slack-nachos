import { editableKey } from '../domain/messageDraft';

export interface FieldError {
  messageId: number | string;
  field: 'actor' | 'channel' | 'content' | 'delay' | 'reference' | 'renderer' | 'credential' | 'order';
  message: string;
}
export function validateTimeline(draft: any) {
  const errors: FieldError[] = [];
  for (const collection of ['messages', 'history'] as const) {
    const messages = draft[collection] ?? [];
    const ids = new Set((collection === 'history' ? messages : [...draft.messages, ...(draft.history ?? [])]).map((m: any) => m.id));
    const seen = new Set();
    for (const message of messages) {
      const add = (field: FieldError['field'], text: string) => errors.push({ messageId: editableKey(collection, message.id ?? ''), field, message: text });
      if (message.id == null || seen.has(message.id)) add('order', 'Every message needs a unique ID.');
      seen.add(message.id);
      if (message.delay != null && (!Number.isFinite(message.delay) || message.delay < 0)) add('delay', 'Use a non-negative delay.');
      if (message.replyTo != null && !ids.has(message.replyTo)) add('reference', 'This reply points to a deleted message.');
      if (!message.disabled && !message.channel && !message.channelLookup?.name && !message.targetCodeChannel) add('channel', 'Pick a channel for this message.');
      if (!message.disabled && (!message.type || ['message', 'simple'].includes(message.type))) {
        if (!message.user) add('actor', 'Choose who sends this message.');
        if (!message.text?.trim() && !message.blocks?.length && !message.image && !message.card) add('content', 'Add message content before saving.');
      }
    }
  }
  const byMessage: Record<string, FieldError[]> = {};
  for (const error of errors) (byMessage[String(error.messageId)] ??= []).push(error);
  return { ok: !errors.length, errors, byMessage, firstInvalidId: errors[0]?.messageId,
    message: errors.length ? `${errors.length} ${errors.length === 1 ? 'issue needs' : 'issues need'} attention before saving.` : '' };
}
