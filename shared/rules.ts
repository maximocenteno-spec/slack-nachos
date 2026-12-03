import type { ScenarioMessage } from './types.js';

/**
 * A step Send Next will actually post. Completed (`displayed`), typed-live (`skip`),
 * and jumped-over (`bypassed`) steps are all out of the auto flow, for different reasons.
 */
export const isRunnable = (step: ScenarioMessage): boolean =>
  !step.displayed && !step.skip && !step.bypassed && !step.disabled;

/** The index of the first step the auto/bulk flow will send next, or -1. */
export const nextIndex = (steps: ScenarioMessage[]): number => steps.findIndex(isRunnable);

/** Whether there are unsent, non-skip, non-bypassed steps remaining. */
export const hasMoreSteps = (steps: ScenarioMessage[]): boolean => steps.some(isRunnable);

/** The next runnable step after a given index (for cascade/autoTrigger). */
export const nextStepAfter = (steps: ScenarioMessage[], index: number): ScenarioMessage | undefined =>
  steps.slice(index + 1).find(isRunnable);
