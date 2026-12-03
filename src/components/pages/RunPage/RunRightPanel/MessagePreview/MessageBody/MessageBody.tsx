import { useTranslation } from 'react-i18next';
import type { CardSpec, MessageReaction, ScenarioMessage } from '@shared/types';
import { emojify } from '../../../../../../utils/messageText';
import { onboardingView, type OnboardingStepInfo } from '../../../../../../utils/onboarding';
import { rowSummary } from '../../../../../Timeline/TimelineRow/rowContent';
import type { SlackNames } from '../../../../../../utils/slackNames';
import Mrkdwn from './Mrkdwn';
import OnboardingTable from './OnboardingTable';
import QuestionCard from './QuestionCard';
import SlackBlocks, { ButtonPill } from './SlackBlocks';
import styles from './MessageBody.classes';

const LinkCard = ({ card }: { card: CardSpec }) => (
  <a className={styles.card} href={card.url} target="_blank" rel="noopener">
    <span className={styles.cardIcon} aria-hidden>
      {card.icon ? emojify(card.icon) : '🔗'}
    </span>
    <span className={styles.cardText}>
      <span className={styles.cardTitle}>{card.title ?? card.url}</span>
      {card.url && <span className={styles.cardUrl}>{card.url}</span>}
    </span>
  </a>
);

const Reactions = ({ reactions }: { reactions: MessageReaction[] }) => {
  const counts = new Map<string, number>();
  for (const { emoji } of reactions) counts.set(emoji, (counts.get(emoji) ?? 0) + 1);
  return (
    <div className={styles.reactions}>
      {[...counts].map(([emoji, count]) => (
        <span key={emoji} className={styles.reaction}>
          {emojify(`:${emoji}:`)} {count}
        </span>
      ))}
    </div>
  );
};

export interface MessageBodyProps {
  message: ScenarioMessage;
  onboarding: OnboardingStepInfo | null;
  names: SlackNames;
}

const MessageBody = ({ message, onboarding, names }: MessageBodyProps) => {
  const { t } = useTranslation();

  if (onboarding?.table.onboardingTable) {
    return (
      <OnboardingTable
        view={onboardingView(onboarding.table.onboardingTable, onboarding.doneTasks)}
        names={names}
      />
    );
  }

  const hasBlocks = Array.isArray(message.blocks) && message.blocks.length > 0;
  const isQuestion = message.type === 'question' && !!message.questions?.length;
  const isButton = message.type === 'button';
  const showText = !!message.text && !hasBlocks;
  const hasContent =
    hasBlocks || isQuestion || isButton || showText || !!message.image || !!message.card;

  if (!hasContent) {
    return <p className={styles.muted}>{rowSummary(message, t)}</p>;
  }

  return (
    <div className={styles.body}>
      {showText && (
        <p className={styles.text}>
          <Mrkdwn text={message.text!} names={names} />
        </p>
      )}
      {message.image && (
        <img className={styles.image} src={`/${encodeURI(message.image)}`} alt={message.image} />
      )}
      {hasBlocks && <SlackBlocks blocks={message.blocks!} names={names} />}
      {isQuestion && <QuestionCard questions={message.questions!} />}
      {isButton && (
        <div className={styles.actions}>
          <ButtonPill
            label={message.button?.text ?? message.text ?? ''}
            style={message.button?.style}
          />
        </div>
      )}
      {message.card && <LinkCard card={message.card} />}
      {!!message.reactions?.length && <Reactions reactions={message.reactions} />}
    </div>
  );
};

export default MessageBody;
