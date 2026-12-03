import type { TFunction } from 'i18next';
import type { ScenarioMessage } from '@shared/types';

const SUMMARY_TYPES = [
  'await_mention',
  'question',
  'code_channel_stream',
  'code_channel_create',
  'code_channel_canvas',
  'code_channel_diff',
  'code_channel_view',
  'code_channel_properties',
  'onboarding_table',
] as const;

type SummaryType = (typeof SUMMARY_TYPES)[number];

export const rowTitle = (message: ScenarioMessage, t: TFunction): string => {
  if (message.user) return message.user;
  if (message.type === 'invite') return t('timeline.titleFallback.invite');
  if (message.type === 'await_mention') return t('timeline.titleFallback.await_mention');
  if (message.type?.startsWith('code_channel_')) {
    return message.codeChannel?.name ?? t('timeline.titleFallback.codeChannel');
  }
  if (message.type === 'question') return t('timeline.titleFallback.question');
  return t('timeline.titleFallback.message');
};

/** Summary for a message with no text; text bodies render through `InlineMrkdwn`. */
export const rowSummary = (message: ScenarioMessage, t: TFunction): string => {
  const user = message.user ?? t('timeline.summary.agent');
  const type = SUMMARY_TYPES.find((summaryType) => summaryType === message.type) as
    SummaryType | undefined;

  if (message.type === 'invite') {
    return t('timeline.summary.invite', { count: message.userIds?.length ?? 0 });
  }
  if (message.type === 'button') {
    return message.button?.text
      ? t('timeline.summary.buttonLabel', { label: message.button.text })
      : t('timeline.summary.button', { user });
  }
  if (type) return t(`timeline.summary.${type}`, { user });
  if (message.image) return t('timeline.summary.image', { user });

  return t('timeline.summary.other', { user, type: message.type ?? '' });
};

/** A live button or question. The next chained step waits for that click or submit. */
export const releasesOnClick = (message: ScenarioMessage): boolean =>
  message.type === 'button' || (!!message.onClick && message.onClick !== 'none');

export const triggerLabel = (trigger: ScenarioMessage | null, t: TFunction): string => {
  if (!trigger) return t('timeline.trigger.start');
  if (trigger.type === 'invite') return t('timeline.trigger.invite');
  if (releasesOnClick(trigger)) return t('timeline.trigger.click');

  const user = trigger.user ?? t('timeline.trigger.agent');
  if (trigger.type?.startsWith('code_channel_')) return t('timeline.trigger.codeChannel', { user });

  return t('timeline.trigger.message', { user });
};

/** Follow-up label when a chained step waits on a different click than the chain header. */
export const chainFollowUp = (
  trigger: ScenarioMessage | null,
  opening: string,
  t: TFunction,
): string | null => {
  const clickTrigger = trigger && releasesOnClick(trigger) ? triggerLabel(trigger, t) : null;
  return clickTrigger && clickTrigger !== opening ? clickTrigger : null;
};
