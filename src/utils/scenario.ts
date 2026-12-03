import type { Scenario } from '@shared/types';

export interface ScenarioStats {
  messages: number;
  channels: number;
}

/**  Message and channel counts, as authored in the scenario file. */
export const scenarioStats = (scenario: Scenario): ScenarioStats => {
  const { channels, channelId } = scenario.metadata;
  return {
    messages: [...(scenario.history ?? []), ...scenario.messages].filter(
      (m) => m.type !== 'onboarding_advance',
    ).length,
    channels: channels ? Object.keys(channels).length : channelId ? 1 : 0,
  };
};
