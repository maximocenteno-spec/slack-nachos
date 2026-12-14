import type { NextResponse } from '@shared/types';
import { nextIndex } from '@shared/rules';
import { ApiError } from '../api/apiClient';
import { cleanDemoContent } from '../api/cleanupApi';
import { getAwaitStatus, sendMessageNow, sendNext, startFrom } from '../api/runApi';
import { undoLast } from '../api/undoApi';
import { writeToLog } from '../stores/logStore';
import { type Hold, type RunError, useRunStore } from '../stores/runStore';
import { useScenarioStore } from '../stores/scenarioStore';
import { useShellStore } from '../stores/shellStore';
import { canOfferOnboardingSkip, nextBeatStepId, runProgress } from '../utils/run';

const SINGLE_DELAY_S = 0.5;
const AUTO_DELAY_S = 1;
const CHAIN_DELAY_MS = 1500;
const POLL_INTERVAL_MS = 1200;
const DEFAULT_ONBOARDING_DELAY_S = 0.8;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const fail = (action: RunError['action'], error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  useRunStore.getState().setError({ action, message });
  if (action === 'undo') writeToLog('log.undoFailed', { message }, 'error');
  else if (action === 'reset') writeToLog('log.resetFailed', { message }, 'error');
  else if (action === 'startFrom') writeToLog('log.startFromFailed', { message }, 'error');
  else writeToLog('log.error', { message }, 'error');
};

const logSent = ({ id, user, channel }: NextResponse) => {
  if (id == null) return;
  useShellStore.getState().markShowStarted();
  if (!user) writeToLog('log.sentNoUser', { id }, 'success', id);
  else if (channel) writeToLog('log.sentIn', { id, user, channel }, 'success', id);
  else writeToLog('log.sent', { id, user }, 'success', id);
};

const logFinished = () =>
  writeToLog(
    useRunStore.getState().sendAutomatically ? 'log.noMoreAuto' : 'log.noMore',
    undefined,
    'success',
  );

// Send Next during a hold resolves it on the server; nothing is posted to Slack.
const logSkipped = ({ id, channel }: NextResponse) => {
  if (channel) writeToLog('log.awaitSkippedIn', { id: id ?? '', channel }, 'warning');
  else writeToLog('log.awaitSkipped', { id: id ?? '' }, 'warning');
};

/** The server owns send-state, so every action ends by re-reading it. */
const refresh = async (): Promise<boolean> => {
  try {
    await useScenarioStore.getState().refresh();
    return true;
  } catch (error) {
    fail('refresh', error);
    return false;
  }
};

let playbackPauseRequested = false;

const shouldContinue = (nextIsChained: boolean): boolean => {
  const { sendAutomatically, includeChained } = useRunStore.getState();
  return !playbackPauseRequested && (sendAutomatically || (includeChained && nextIsChained));
};

const nextIsChained = (): boolean => {
  const messages = useScenarioStore.getState().scenario?.messages ?? [];
  return messages[nextIndex(messages)]?.sendAutomatically === true;
};

/**
 * Bumps when a scenario switch starts, so a send loop or hold poll from the previous
 * demo stops at its next check instead of posting into the new one.
 */
let runEpoch = 0;

/** Bumps on every hold so a poll loop from an older hold stops on its next check. */
let holdGeneration = 0;

/** The unsent onboarding_advance steps that follow an onboarding table. */
const onboardingSteps = (tableId: number) => {
  const messages = useScenarioStore.getState().scenario?.messages ?? [];
  const index = messages.findIndex((message) => message.id === tableId);
  if (messages[index]?.type !== 'onboarding_table') return [];
  const steps = [];
  for (const message of messages.slice(index + 1)) {
    if (message.type !== 'onboarding_advance') break;
    if (!message.displayed && message.id != null) steps.push(message);
  }
  return steps;
};

const scenarioFilename = () => useScenarioStore.getState().scenario?.filename ?? null;

const isCurrentRun = (epoch: number, filename: string | null) =>
  epoch === runEpoch && scenarioFilename() === filename;

const isHolding = (generation: number) =>
  generation === holdGeneration && useRunStore.getState().hold !== null;

/**
 * Keeps the wait that was showing before a failed Send next, when Slack is still armed.
 * A lost response that already released the hold clears it instead.
 */
const restoreHold = async (previousHold: Hold | null, epoch: number, filename: string | null) => {
  if (!previousHold || !isCurrentRun(epoch, filename)) return;

  try {
    const status = await getAwaitStatus();
    if (!isCurrentRun(epoch, filename)) return;
    if (!(status.armed && !status.resolved)) {
      useRunStore.getState().setHold(null);
      return;
    }
  } catch {
    if (!isCurrentRun(epoch, filename)) return;
  }

  useRunStore.getState().setHold(previousHold);
  void pollHold(holdGeneration, epoch, filename);
};

/** Polls until the Socket Mode listener resolves the hold, or a newer action replaces it. */
const pollHold = async (generation: number, epoch: number, filename: string | null) => {
  while (isHolding(generation) && isCurrentRun(epoch, filename)) {
    await wait(POLL_INTERVAL_MS);
    if (!isHolding(generation) || !isCurrentRun(epoch, filename)) return;

    let status;
    try {
      status = await getAwaitStatus();
    } catch {
      continue;
    }
    if (!isHolding(generation) || !isCurrentRun(epoch, filename)) return;
    if (status.armed && !status.resolved) continue;

    if (!(await refresh())) return;
    if (!isHolding(generation) || !isCurrentRun(epoch, filename)) return;

    const kind = useRunStore.getState().hold?.kind ?? 'mention';
    useRunStore.getState().setHold(null);
    if (!status.resolved) return;
    writeToLog(`log.holdCaught.${kind}`, undefined, 'success');
    if (shouldContinue(nextIsChained())) void runService.sendNext();
    else if (nextIsChained()) writeToLog('log.autoPaused');
  }
};

const startHold = (result: NextResponse, epoch: number, filename: string | null) => {
  if (!isCurrentRun(epoch, filename)) return;
  useRunStore.getState().setHold({
    stepId: result.id ?? null,
    kind: result.kind ?? 'mention',
    label: result.label ?? null,
    waitShort: result.waitShort ?? null,
  });
  if (result.label) writeToLog('log.holdWaiting', { label: result.label }, 'warning');
  else writeToLog(`log.holdWaitingKind.${result.kind ?? 'mention'}`, undefined, 'warning');
  void pollHold(++holdGeneration, epoch, filename);
};

/** Allow Pause to cancel the gap between automatic sends immediately. */
const waitForAutoPlayDelay = async () => {
  if (!useRunStore.getState().sendAutomatically) return;
  await new Promise<void>(resolve => {
    let timer: ReturnType<typeof setTimeout>;
    let unsubscribe = () => {};
    const finish = () => { clearTimeout(timer); unsubscribe(); resolve(); };
    unsubscribe = useRunStore.subscribe(state => { if (!state.sendAutomatically) finish(); });
    timer = setTimeout(finish, 1000);
    if (!useRunStore.getState().sendAutomatically) finish();
  });
};

const sendUntilStop = async (
  epoch: number,
  filename: string | null,
  firstSend?: () => Promise<NextResponse>,
) => {
  let send = firstSend;
  for (;;) {
    if (!isCurrentRun(epoch, filename)) return;

    const delay = useRunStore.getState().sendAutomatically ? AUTO_DELAY_S : SINGLE_DELAY_S;
    const result = send ? await send() : await sendNext(delay);
    send = undefined;
    if (!isCurrentRun(epoch, filename)) return;

    if (result.awaiting) {
      // Question and button steps are posted before the wait; await_mention posts nothing.
      if (result.kind === 'question' || result.kind === 'button') logSent(result);
      await refresh();
      if (!isCurrentRun(epoch, filename)) return;
      startHold(result, epoch, filename);
      return;
    }

    // The server confirmed this step moved past the wait. Only then drop the hold.
    useRunStore.getState().setHold(null);
    if (result.awaitResolved) logSkipped(result);
    else logSent(result);
    if (!(await refresh())) return;
    if (!isCurrentRun(epoch, filename)) return;

    if (!result.hasMore) {
      logFinished();
      return;
    }
    const chained = result.autoTrigger === true;
    if (!shouldContinue(chained)) {
      if (chained) writeToLog('log.autoPaused');
      return;
    }
    if (useRunStore.getState().sendAutomatically) {
      await waitForAutoPlayDelay();
      if (!isCurrentRun(epoch, filename) || !shouldContinue(chained)) return;
    } else {
      writeToLog('log.autoChained', { seconds: CHAIN_DELAY_MS / 1000 });
      await wait(CHAIN_DELAY_MS);
      if (!isCurrentRun(epoch, filename) || !shouldContinue(chained)) return;
      writeToLog('log.triggeringNext');
    }
  }
};

export const runService = {
  /** Start or resume automatic playback without duplicating an in-flight send. */
  playAutomatically: async () => {
    const run = useRunStore.getState();
    if ((run.pending && run.pending !== 'next') || (run.hold && run.pending !== 'next')) return;
    playbackPauseRequested = false;
    run.setSendAutomatically(true);
    if (!run.pending) await runService.sendNext();
  },
  /** Finish the in-flight request, then stop automatic and chained continuation. */
  pausePlayback: () => {
    playbackPauseRequested = true;
    useRunStore.getState().setSendAutomatically(false);
  },
  currentEpoch: () => runEpoch,

  /**
   * Invalidates in-flight send loops and hold polls. Returns null while a send or undo
   * is still running — the caller must not change scenarios in that case.
   */
  beginScenarioSwitch: (): number | null => {
    if (useRunStore.getState().pending) return null;
    holdGeneration += 1;
    return ++runEpoch;
  },

  /** Clears a hold the server dropped, or resumes polling when the switch did not apply. */
  finishScenarioSwitch: (epoch: number, applied: boolean) => {
    if (epoch !== runEpoch) return;
    if (applied) {
      useRunStore.getState().setHold(null);
      useShellStore.getState().resetShowTimer();
      return;
    }
    if (!useRunStore.getState().hold) return;
    void pollHold(++holdGeneration, epoch, scenarioFilename());
  },

  /**
   * Sends the next step, then keeps going while Send automatically is on or the following step
   * is chained. Sending during a hold is the manual skip: the server releases the hold.
   * The hold stays on screen until that response arrives.
   */
  sendNext: async () => {
    const run = useRunStore.getState();
    if (run.pending) return;
    playbackPauseRequested = false;
    const epoch = runEpoch;
    const filename = scenarioFilename();
    const previousHold = run.hold;
    run.setError(null);
    run.setPending('next');
    writeToLog(run.sendAutomatically ? 'log.autoStart' : 'log.triggeringNext');
    // Stop the poll from advancing the same hold, without hiding it before Slack answers.
    holdGeneration += 1;
    try {
      await sendUntilStop(epoch, filename);
    } catch (error) {
      if (!isCurrentRun(epoch, filename)) return;
      if (error instanceof ApiError && error.status === 404) {
        useRunStore.getState().setHold(null);
        logFinished();
        await refresh();
        return;
      }
      fail('send', error);
      await restoreHold(previousHold, epoch, filename);
    } finally {
      useRunStore.getState().setPending(null);
    }
  },

  undoLast: async () => {
    const run = useRunStore.getState();
    if (run.pending || run.hold) return;
    run.setError(null);
    run.setPending('undo');
    writeToLog('log.undoingLast');
    try {
      const { removed } = await undoLast();
      if (removed) {
        writeToLog('log.undone', {
          id: removed.id ?? '',
          user: removed.user ?? '',
          text: removed.text.slice(0, 60),
        });
      }
      await refresh();
    } catch (error) {
      fail('undo', error);
    } finally {
      useRunStore.getState().setPending(null);
    }
  },

  reset: async (removeFromSlack: boolean) => {
    const run = useRunStore.getState();
    if (run.pending) return;

    const messages = useScenarioStore.getState().scenario?.messages ?? [];
    const firstBeatId = runProgress(messages).heads.find(
      (step) => step.id != null && !step.skip,
    )?.id;
    if (firstBeatId == null) {
      const error = new Error('No beat to reset to');
      fail('reset', error);
      throw error;
    }

    const epoch = runEpoch;
    const filename = scenarioFilename();
    run.setError(null);
    run.setPending('reset');
    holdGeneration += 1;
    writeToLog(removeFromSlack ? 'log.resetCleaning' : 'log.resetRewinding');

    try {
      if (removeFromSlack) {
        const result = await cleanDemoContent();
        if (!result.success) throw new Error(result.error || 'Clean demo failed');
        const deleted = result.deleted ?? 0;
        writeToLog('log.resetCleanDone', { deleted }, 'success');
        if (result.errors?.length) {
          writeToLog('log.resetWarnings', { message: result.errors.join('; ') }, 'warning');
        }
      } else {
        const result = await startFrom({
          stepId: firstBeatId,
          clearMessages: false,
          send: false,
        });
        if (!result.success) throw new Error(result.message || 'Reset failed');
        writeToLog('log.resetDone', undefined, 'success');
      }

      if (!isCurrentRun(epoch, filename)) return;
      useRunStore.getState().setHold(null);
      useShellStore.getState().resetShowTimer();
      await refresh();
    } catch (error) {
      if (!isCurrentRun(epoch, filename)) return;
      fail('reset', error);
      throw error;
    } finally {
      useRunStore.getState().setPending(null);
    }
  },

  /**
   * Skips the rest of the current onboarding beat and moves the run pointer to the
   * first message of the next beat via POST /api/start-from without sending it.
   */
  skipOnboarding: async () => {
    const run = useRunStore.getState();
    if (run.pending || run.hold) return;

    const messages = useScenarioStore.getState().scenario?.messages ?? [];
    const progress = runProgress(messages);
    if (!canOfferOnboardingSkip(progress)) return;

    const stepId = nextBeatStepId(messages, progress.current);
    if (stepId == null) return;

    const epoch = runEpoch;
    const filename = scenarioFilename();
    run.setError(null);
    run.setPending('skip');
    holdGeneration += 1;
    writeToLog('log.skippingOnboarding');

    try {
      const result = await startFrom({
        stepId,
        clearMessages: false,
        send: false,
      });
      if (!isCurrentRun(epoch, filename)) return;
      if (!result.success) throw new Error(result.message || 'Skip failed');

      useRunStore.getState().setHold(null);
      writeToLog('log.onboardingSkipped', { id: stepId }, 'success');
      await refresh();
    } catch (error) {
      if (!isCurrentRun(epoch, filename)) return;
      // start-from may have already bypassed remaining onboarding steps before failing.
      fail('skip', error);
      await refresh();
    } finally {
      useRunStore.getState().setPending(null);
    }
  },

  startFrom: async (stepId: number, beatIndex: number, clearMessages: boolean) => {
    const run = useRunStore.getState();
    if (run.pending) return;
    const epoch = runEpoch;
    const filename = scenarioFilename();
    const total = runProgress(useScenarioStore.getState().scenario?.messages ?? []).total;
    run.setError(null);
    run.setPending('startFrom');
    run.setStartFromBeat(beatIndex);
    if (beatIndex >= 0 && beatIndex < total)
      writeToLog('log.startingFrom', { beat: beatIndex + 1 });

    const firstSend = async () => {
      const delay = useRunStore.getState().sendAutomatically ? AUTO_DELAY_S : SINGLE_DELAY_S;
      const result = await startFrom({ stepId, clearMessages, defaultDelay: delay });
      if (!result.success) throw new Error(result.message || 'Start from failed');
      if (result.deleted) writeToLog('log.startFromCleared', { deleted: result.deleted });
      if (result.errors?.length) {
        writeToLog('log.startFromWarnings', { message: result.errors.join('; ') }, 'warning');
      }
      if (result.state && isCurrentRun(epoch, filename)) {
        useScenarioStore.getState().applyState(result.state);
      }
      return result;
    };

    try {
      await sendUntilStop(epoch, filename, firstSend);
    } catch (error) {
      if (!isCurrentRun(epoch, filename)) return;
      fail('startFrom', error);
      await refresh();
    } finally {
      useRunStore.getState().setPending(null);
      useRunStore.getState().setStartFromBeat(null);
    }
  },

  /** Posts one step immediately and marks it sent. Send next skips it later. */
  sendNow: async (id: number) => {
    const run = useRunStore.getState();
    if (run.pending) return;
    const epoch = runEpoch;
    const filename = scenarioFilename();
    run.setError(null);
    run.setPending('sendNow');
    run.setSendingNowId(id);
    writeToLog('log.sendingNow', { id });
    try {
      const { user, channel } = await sendMessageNow(id);
      useShellStore.getState().markShowStarted();
      if (!user) writeToLog('log.sentNowNoUser', { id }, 'success', id);
      else if (channel) writeToLog('log.sentNowIn', { id, user, channel }, 'success', id);
      else writeToLog('log.sentNow', { id, user }, 'success', id);
      await refresh();

      // An onboarding table is one beat: Send now also runs its steps, one by one.
      const steps = onboardingSteps(id);
      if (steps.length > 0) writeToLog('log.onboardingSteps', { id, count: steps.length });
      for (const step of steps) {
        await wait((step.delay ?? DEFAULT_ONBOARDING_DELAY_S) * 1000);
        if (!isCurrentRun(epoch, filename)) return;
        await sendMessageNow(step.id!);
        await refresh();
      }
      if (steps.length > 0) writeToLog('log.onboardingDone', { id }, 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      useRunStore.getState().setError({ action: 'sendNow', message });
      writeToLog('log.sendNowFailed', { id, message }, 'error');
    } finally {
      useRunStore.getState().setPending(null);
      useRunStore.getState().setSendingNowId(null);
    }
  },
};
