import type { TFunction } from 'i18next';
import type { Hold, RunAction, RunError } from '../../stores/runStore';
import { beatRoute, type RunProgress } from '../../utils/run';
import type { BadgeColor } from '../common/Badge/Badge';

export const isSendingAction = (pending: RunAction | null): boolean =>
  pending === 'next' || pending === 'sendNow' || pending === 'startFrom';

export const getStatus = (
  progress: RunProgress,
  pending: RunAction | null,
  hold: Hold | null,
  error: RunError | null,
  t: TFunction,
): { color: BadgeColor; label: string } => {
  if (isSendingAction(pending)) return { color: 'primary', label: t('runner.status.sending') };
  if (pending === 'skip') return { color: 'primary', label: t('runner.status.skipping') };
  if (pending === 'undo') return { color: 'primary', label: t('runner.status.undoing') };
  if (pending === 'reset') return { color: 'primary', label: t('runner.status.resetting') };
  if (hold) return { color: 'warning', label: hold.waitShort ?? t('runner.status.waiting') };
  if (error) return { color: 'danger', label: t('runner.status.failed') };
  if (progress.next === null) {
    if (progress.total === 0) return { color: 'neutral', label: t('runner.noMessages') };
    return { color: 'neutral', label: t('runner.status.finished') };
  }
  return { color: 'success', label: t('runner.status.ready') };
};

export const getTitle = (
  progress: RunProgress,
  preview: number | null,
  currentNumber: number,
  t: TFunction,
): string => {
  if (preview !== null) {
    return t('runner.previewTitle', { current: preview + 1, total: progress.total });
  }
  if (progress.next) return t('runner.title', { current: currentNumber, total: progress.total });
  if (progress.total === 0) return t('runner.noMessages');
  return t('runner.finishedTitle');
};

export const getRoute = (progress: RunProgress, preview: number | null, t: TFunction): string => {
  const step = preview === null ? progress.next : progress.heads[preview];
  if (!step) {
    if (progress.total === 0) return '';
    return t('runner.finishedDescription', { completed: progress.total, total: progress.total });
  }

  const { sender, channel } = beatRoute(step, progress.heads);
  if (sender && channel) return `${sender} → ${channel}`;
  return sender || channel;
};

export const getStage = (progress: RunProgress, preview: number | null) => {
  const index = preview === null ? progress.current : preview;
  if (index < 0) return null;
  return progress.stages[index] ?? null;
};

export const getActionLabel = (
  progress: RunProgress,
  pending: RunAction | null,
  t: TFunction,
): string => {
  if (pending === 'next') return t('runner.sending');
  if (progress.nextAction?.type === 'onboarding_advance') return t('runner.showNextUpdate');
  return t('runner.sendNext');
};

export const getPositionLabel = (
  progress: RunProgress,
  currentNumber: number,
  t: TFunction,
): string =>
  progress.total === 0
    ? t('runner.noMessages')
    : t('runner.position', { current: currentNumber, total: progress.total });

export const formatElapsed = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};
