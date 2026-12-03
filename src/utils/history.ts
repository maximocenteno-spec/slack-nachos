import type { ScenarioMessage } from '@shared/types';

export const isHistoryMissing = (history: ScenarioMessage[] | undefined): boolean =>
  (history ?? []).some((message) => !message.displayed);

export const isHistoryReady = (history: ScenarioMessage[] | undefined): boolean =>
  !!history?.length && history.every((message) => message.displayed);
