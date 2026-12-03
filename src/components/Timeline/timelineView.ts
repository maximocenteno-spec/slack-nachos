import type { TFunction } from 'i18next';
import type { BeatState } from '../../utils/run';
import type {
  PresenterBuckets,
  TimelineGroup,
  TimelineRow as TimelineRowData,
} from '../../utils/timeline';

export type TimelineRowEmphasis = 'current' | 'next';

export const isRowCurrent = (state: BeatState, emphasis: TimelineRowEmphasis | null): boolean =>
  state === 'next' || emphasis === 'current';

export const isRowWaiting = (
  messageId: number | null | undefined,
  holdStepId: number | null,
): boolean => holdStepId !== null && messageId === holdStepId;

export const isRowSendingNow = (
  messageId: number | null | undefined,
  sendingNowId: number | null,
): boolean => sendingNowId !== null && sendingNowId === messageId;

export const isRowSkipped = (state: BeatState): boolean =>
  state === 'skipped' || state === 'bypassed';

export const canSendRowNow = (row: TimelineRowData): boolean =>
  !row.history &&
  !row.message.disabled &&
  row.state !== 'sent' &&
  row.state !== 'skipped' &&
  !row.message.displayed &&
  !row.message.bypassed &&
  row.message.id != null;

/** Presenter Mode CURRENT / NEXT markers for a flat row list. */
export const getRowEmphasis = (
  row: TimelineRowData,
  nextBeat: number | null,
): TimelineRowEmphasis | null => {
  if (row.state === 'next') return 'current';
  if (row.beat === nextBeat) return 'next';
  return null;
};

export const groupHasBeat = (group: TimelineGroup, beat: number): boolean =>
  group.entries.some((entry) => {
    if (entry.kind === 'chain') return entry.entries.some((item) => item.beat === beat);
    return entry.beat === beat;
  });

export const getDoneAccordionTitle = (buckets: PresenterBuckets, t: TFunction): string => {
  const parts = [
    buckets.completedCount > 0
      ? t('timeline.completedCount', { count: buckets.completedCount })
      : null,
    buckets.skippedCount > 0 ? t('timeline.skippedCount', { count: buckets.skippedCount }) : null,
  ].filter(Boolean);

  return parts.join(' · ') || t('timeline.doneFallback', { count: buckets.done.length });
};

export interface MessageCardHighlights {
  isWaiting: boolean;
  isCurrent: boolean;
  highlightAsCurrent: boolean;
  highlightAsNext: boolean;
  highlightAsSkipped: boolean;
  highlightAsPreviewed: boolean;
  isPresenterCurrent: boolean;
}

/** Outer MessageCard chrome derived from row + hold + emphasis. */
export const getMessageCardHighlights = (
  row: TimelineRowData,
  holdStepId: number | null,
  emphasis: TimelineRowEmphasis | null,
  previewed: boolean,
): MessageCardHighlights => {
  const isWaiting = isRowWaiting(row.message.id, holdStepId);
  const isCurrent = isRowCurrent(row.state, emphasis);
  const isNextEmphasis = emphasis === 'next';

  return {
    isWaiting,
    isCurrent,
    highlightAsCurrent: !isWaiting && isCurrent,
    highlightAsNext: !isWaiting && isNextEmphasis,
    highlightAsSkipped: !isWaiting && !isCurrent && isRowSkipped(row.state),
    highlightAsPreviewed: previewed && !isCurrent,
    isPresenterCurrent: emphasis === 'current',
  };
};
