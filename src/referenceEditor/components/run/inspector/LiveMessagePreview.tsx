import { senderDisplayName } from '../../../../utils/senderDisplay';
import type { ReactNode } from 'react';
import type { ScenarioMessage } from '@shared/types';
import { avatarColor, avatarInitial, formatMentions, inviteeName } from '../../../domain/format';
import { Badge, Card, Icon, Text } from '../../ui';
import { BlocksPreview } from '../../timeline/parts/BlocksPreview';
import { CodeChannelPreview } from '../../timeline/parts/CodeChannelPreview';
import { LinkCard, Reactions } from '../../timeline/parts/LinkCard';
import { Mrkdwn } from '../../timeline/parts/Mrkdwn';
import { QuestionCard } from '../../timeline/parts/QuestionCard';
import { rowBadges, rowSummary, rowTitle } from '../timeline/rowContent';
import { ThinkingBlockCard } from './ThinkingBlockCard';
import { OnboardingTablePreview } from './OnboardingTablePreview';

/**
 * The live message preview (Ticket 005, R1–R2): a Slack-style rendering of the
 * selected (or next) step — persona avatar, name, type tag, delay, a one-line
 * summary, and a type-appropriate rich body reusing the existing preview parts
 * (Block Kit likeness, AskUserQuestion card, code-channel surfaces, link cards,
 * mrkdwn) plus the structured thinking-block card for streams.
 *
 * It is a PURE function of (step, persona/mention context): same input → same
 * output, no side effects. It never executes a step or contacts Slack — it only
 * draws what the audience will see.
 */
export interface LiveMessagePreviewProps {
  /** The step to preview; `null` renders the empty "select a message" state. */
  step: ScenarioMessage | null;
  personaTypes: Record<string, string>;
  mentionNames: Record<string, string>;
  /** Slack user id → display name, for invite / await rows. */
  userNames: Record<string, string>;
  /** Slack user id → persona key, for invite / await rows. */
  idToPersona: Record<string, string>;
  /** The scenario declares interactivity, so question cards can read as live. */
  interactivity?: boolean;
  /** Force the loading / error state (the preview itself never loads anything). */
  status?: 'ready' | 'loading' | 'error';
  errorMessage?: string;
}

/** The rich, type-appropriate body — reuses the existing preview parts. */
function PreviewBody({
  step,
  mentionNames,
  userNames,
  idToPersona,
  interactivity,
}: {
  step: ScenarioMessage;
  mentionNames: Record<string, string>;
  userNames: Record<string, string>;
  idToPersona: Record<string, string>;
  interactivity: boolean;
}) {
  if (step.type === 'code_channel_stream') {
    return <ThinkingBlockCard step={step} />;
  }

  if (step.type?.startsWith('code_channel_')) {
    return (
      <div className="cc-preview">
        <CodeChannelPreview step={step} />
      </div>
    );
  }

  if (step.type === 'question') {
    const live = !!(step.onClick && step.onClick !== 'none' && interactivity);
    return (
      <>
        {step.text ? (
          <p className="sdc-msg-preview__text">
            <Mrkdwn text={formatMentions(step.text, mentionNames)} />
          </p>
        ) : null}
        <QuestionCard step={step} live={live} />
      </>
    );
  }

  if (step.type === 'onboarding_table') {
    return <OnboardingTablePreview step={step} />;
  }

  if (step.type === 'button') {
    const style = step.button?.style;
    return (
      <>
        {step.text ? (
          <p className="sdc-msg-preview__text">
            <Mrkdwn text={formatMentions(step.text, mentionNames)} />
          </p>
        ) : null}
        <span
          className={`sdc-msg-preview__button${style ? ` sdc-msg-preview__button--${style}` : ''}`}
        >
          {step.button?.text || 'Button'}
        </span>
      </>
    );
  }

  if (step.type === 'invite') {
    const invitees = (step.userIds || [])
      .map((id) => inviteeName(id, userNames, idToPersona))
      .join(', ');
    return <p className="sdc-msg-preview__text">{invitees || '(no users)'} self-join this channel.</p>;
  }

  if (step.type === 'await_mention') {
    const who = step.mentionUserId
      ? inviteeName(step.mentionUserId, userNames, idToPersona)
      : 'the agent';
    const expected = step.matchText || step.textMatch || step.text || '';
    return (
      <p className="sdc-msg-preview__text">
        Waits for @{who} to post{expected ? `: “${formatMentions(expected, mentionNames)}”` : '.'}
      </p>
    );
  }

  const isBlocks = step.type === 'block' && Array.isArray(step.blocks) && step.blocks.length > 0;
  const hasText = !isBlocks && (!!step.text || !!step.image);
  const hasCard = !!step.card;

  if (!isBlocks && !hasText && !hasCard) {
    // A recognised message shape with nothing to draw (e.g. a bare action step).
    return (
      <p className="sdc-msg-preview__text sdc-msg-preview__text--muted">
        No message body to preview for this step.
      </p>
    );
  }

  return (
    <>
      {isBlocks ? <BlocksPreview step={step} /> : null}
      {hasText ? (
        <p className="sdc-msg-preview__text">
          {step.image ? `[image: ${step.image.split('/').pop()}] ` : ''}
          <Mrkdwn text={formatMentions(step.text, mentionNames)} />
        </p>
      ) : null}
      {hasCard ? <LinkCard card={step.card!} /> : null}
      <Reactions step={step} />
    </>
  );
}

function PreviewShell({ children }: { children: ReactNode }) {
  return (
    <Card className="sdc-msg-preview" aria-label="Live message preview">
      {children}
    </Card>
  );
}

export function LiveMessagePreview({
  step,
  personaTypes,
  mentionNames,
  userNames,
  idToPersona,
  interactivity = false,
  status = 'ready',
  errorMessage,
}: LiveMessagePreviewProps) {
  if (status === 'loading') {
    return (
      <PreviewShell>
        <div className="sdc-msg-preview__state" aria-busy="true">
          <span className="sdc-msg-preview__spinner" aria-hidden />
          <Text variant="supporting">Preparing preview…</Text>
        </div>
      </PreviewShell>
    );
  }

  if (status === 'error') {
    return (
      <PreviewShell>
        <div className="sdc-msg-preview__state sdc-msg-preview__state--error" role="alert">
          <Icon name="info" />
          <Text variant="supporting">{errorMessage ?? 'This step could not be previewed.'}</Text>
        </div>
      </PreviewShell>
    );
  }

  if (!step) {
    return (
      <PreviewShell>
        <div className="sdc-msg-preview__state">
          <Icon name="sparkle" />
          <Text variant="supporting">Select a message to preview it here.</Text>
        </div>
      </PreviewShell>
    );
  }

  const name = step.user ? senderDisplayName(step.user, userNames, personaTypes[step.user]) : rowTitle(step);
  const summary = rowSummary(step, mentionNames);
  const isStream = step.type === 'code_channel_stream';
  // Type tags: the persona role (APP / AGENT) and any surface chip, minus the
  // timeline-only CURRENT marker and the THINKING BLOCK chip the body owns.
  const tags = rowBadges(step, 'idle', personaTypes).filter(
    (badge) => badge.label !== 'CURRENT' && badge.label !== 'THINKING BLOCK',
  );
  const delay = step.delay ?? 0;

  return (
    <PreviewShell>
      <div className="sdc-msg-preview__header">
        <span
          className="sdc-msg-preview__avatar"
          style={{ background: avatarColor(step.user) }}
          aria-hidden
        >
          {avatarInitial(step.user)}
        </span>
        <div className="sdc-msg-preview__meta">
          <div className="sdc-msg-preview__titleline">
            <Text as="span" variant="body-strong" className="sdc-msg-preview__name">
              {name}
            </Text>
            {tags.map((tag) => (
              <Badge key={tag.label} tone={tag.tone} icon={tag.icon}>
                {tag.label}
              </Badge>
            ))}
            {delay > 0 ? (
              <span className="sdc-msg-preview__time" title={`Delay ${delay}s before this step`}>
                <Icon name="clock" size="sm" />
                {delay}s
              </span>
            ) : null}
          </div>
          {/* For a stream the summary is redundant with the card title, so it is
              dropped in favour of the thinking-block card below. */}
          {isStream ? null : <p className="sdc-msg-preview__summary">{summary}</p>}
        </div>
      </div>

      <div className="sdc-msg-preview__body">
        <PreviewBody
          step={step}
          mentionNames={mentionNames}
          userNames={userNames}
          idToPersona={idToPersona}
          interactivity={interactivity}
        />
      </div>
    </PreviewShell>
  );
}
