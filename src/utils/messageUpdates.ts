import type { ScenarioMessage } from '@shared/types';
import { executionParts, stageProgress } from './run';

export function messageUpdates(messages: ScenarioMessage[], message: ScenarioMessage) {
  if (message.type !== 'onboarding_table' || !message.onboardingTable) return null;
  const start = messages.indexOf(message);
  if (start < 0) return null;
  let end = start + 1;
  while (messages[end]?.type === 'onboarding_advance') end++;
  const beat = messages.slice(start, end);
  const parts = executionParts(beat);
  if (parts.length < 2) return null;
  const stage = stageProgress(beat);
  return {
    current: stage?.current ?? parts.length,
    total: parts.length,
    complete: stage === null,
    parts: parts.map((part, index) => ({
      number: index + 1,
      title: part[0] === message ? 'Post initial message' : part[0]?.text || 'Update message',
      automatic: part.slice(1).map(step => step.text || 'Update message'),
      state: part.every(step => step.displayed || step.bypassed) ? 'done' as const
        : stage?.current === index + 1 ? 'current' as const : 'upcoming' as const,
    })),
  };
}
export type MessageUpdateProgress = NonNullable<ReturnType<typeof messageUpdates>>;
