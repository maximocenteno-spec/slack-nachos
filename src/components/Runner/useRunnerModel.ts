import { useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { runService } from '../../services/runService';
import { useRunStore } from '../../stores/runStore';
import { useScenarioStore } from '../../stores/scenarioStore';
import {
  canOfferOnboardingSkip,
  completedPartRatio,
  nextBeatStepId,
  runProgress,
} from '../../utils/run';
import {
  getActionLabel,
  getPositionLabel,
  getRoute,
  getStage,
  getStatus,
  getTitle,
} from './runnerView';
import { useRunnerShortcuts } from './useRunnerShortcuts';

interface RunnerModelParams {
  preview: number | null;
  onPreview: (index: number | null) => void;
  presenter: boolean;
}

export const useRunnerModel = ({ preview, onPreview, presenter }: RunnerModelParams) => {
  const { t } = useTranslation();
  const scenario = useScenarioStore((state) => state.scenario);
  const sentLogCount = useScenarioStore((state) => state.sentLogCount);
  const pending = useRunStore((state) => state.pending);
  const hold = useRunStore((state) => state.hold);
  const error = useRunStore((state) => state.error);
  const previewMode = useRunStore((state) => state.previewMode);

  const executing = pending !== null || hold !== null;
  // A timeline click only fills the preview. Jump is what moves this card.
  const activePreview = !executing && previewMode === 'jump' ? preview : null;

  useEffect(() => {
    if (executing && preview !== null) onPreview(null);
  }, [executing, preview, onPreview]);

  const progress = useMemo(
    () => (scenario ? runProgress(scenario.messages, hold?.stepId) : null),
    [scenario, hold?.stepId],
  );

  const finished = !!progress && progress.next === null && hold === null;
  const canUndo = sentLogCount > 0 && !executing;
  const canSend = pending === null && !finished;

  const clearPreview = useCallback(() => {
    if (preview !== null) onPreview(null);
  }, [preview, onPreview]);

  const sendNext = useCallback(() => {
    clearPreview();
    void runService.sendNext();
  }, [clearPreview]);

  const undo = useCallback(() => void runService.undoLast(), []);

  const skipOnboarding = () => {
    clearPreview();
    void runService.skipOnboarding();
  };

  useRunnerShortcuts({ presenter, canUndo, canSend, onUndo: undo, onSend: sendNext });

  if (!progress) return null;

  const skipStepId = canOfferOnboardingSkip(progress)
    ? nextBeatStepId(scenario?.messages ?? [], progress.current)
    : null;
  const currentNumber = finished || progress.current < 0 ? progress.total : progress.current + 1;

  return {
    progress,
    messages: scenario?.messages ?? [],
    pending,
    error,
    executing,
    preview,
    activePreview,
    onPreview,
    canUndo,
    canReset: pending === null,
    canSend,
    showSkip: skipStepId != null,
    canSkip: skipStepId != null && !executing,
    status: getStatus(progress, pending, hold, error, t),
    title: getTitle(progress, activePreview, currentNumber, t),
    route: getRoute(progress, activePreview, t),
    stage: getStage(progress, activePreview),
    actionLabel: getActionLabel(progress, pending, t),
    positionLabel: getPositionLabel(progress, currentNumber, t),
    errorMessage: error ? t(`runner.errors.${error.action}`, { message: error.message }) : null,
    partFill: progress.stages.map((stage) => (stage ? completedPartRatio(stage) : null)),
    sendNext,
    skipOnboarding,
    undo,
  };
};

export type RunnerModel = NonNullable<ReturnType<typeof useRunnerModel>>;
