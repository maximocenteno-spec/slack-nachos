import { useMemo } from 'react';
import { useRunStore } from '../../stores/runStore';
import { useScenarioStore } from '../../stores/scenarioStore';
import { runProgress, type BeatState } from '../../utils/run';
import { buildPresenterBuckets, buildTimeline, flattenTimelineRows } from '../../utils/timeline';

interface TimelineModelParams {
  preview: number | null;
  presenter: boolean;
}

export const useTimelineModel = ({ preview, presenter }: TimelineModelParams) => {
  const scenario = useScenarioStore((state) => state.scenario);
  const heldStepId = useRunStore((state) => state.hold?.stepId);
  const executing = useRunStore((state) => state.pending !== null || state.hold !== null);
  const startFromBeat = useRunStore((state) => state.startFromBeat);

  const activePreview = startFromBeat ?? (executing ? null : preview);

  const progress = useMemo(
    () => (scenario ? runProgress(scenario.messages, heldStepId) : null),
    [scenario, heldStepId],
  );
  const groups = useMemo(
    () =>
      progress
        ? buildTimeline(progress.heads, progress.beats, !!scenario?.metadata.interactivity)
        : [],
    [progress, scenario],
  );
  const historyGroups = useMemo(() => {
    const history = scenario?.history ?? [];
    const states = history.map((message): BeatState => (message.displayed ? 'sent' : 'pending'));
    return buildTimeline(history, states, false, true);
  }, [scenario]);
  const buckets = useMemo(
    () => (presenter ? buildPresenterBuckets(flattenTimelineRows(groups)) : null),
    [presenter, groups],
  );

  if (!progress) return null;

  return {
    groups,
    historyGroups,
    buckets,
    activePreview,
    currentBeat: progress.current,
    hasHistory: !presenter && historyGroups.length > 0,
    presenterCurrentBeat: buckets?.current?.beat,
  };
};

export type TimelineModel = NonNullable<ReturnType<typeof useTimelineModel>>;
