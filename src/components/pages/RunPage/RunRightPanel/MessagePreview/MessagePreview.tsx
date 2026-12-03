import { senderDisplayName } from '../../../../../utils/senderDisplay';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import { nextIndex } from '@shared/rules';
import { useRunStore } from '../../../../../stores/runStore';
import { useScenarioStore } from '../../../../../stores/scenarioStore';
import { getAvatarColor } from '../../../../../utils/messageText';
import { onboardingStep } from '../../../../../utils/onboarding';
import { beatPreviewIndex, beatRoute, runProgress } from '../../../../../utils/run';
import Badge from '../../../../common/Badge/Badge';
import Button from '../../../../common/buttons/Button/Button';
import Icon from '../../../../common/Icon/Icon';
import Modal from '../../../../common/Modal/Modal';
import { buildSlackNames } from '../../../../../utils/slackNames';
import MessageBody from './MessageBody/MessageBody';
import styles from './MessagePreview.classes';

const MessagePreview = () => {
  const { t } = useTranslation();
  const scenario = useScenarioStore((state) => state.scenario);
  const status = useScenarioStore((state) => state.status);
  const error = useScenarioStore((state) => state.error);
  const mentionNames = useScenarioStore((state) => state.mentionNames);
  const personaTypes = useScenarioStore((state) => state.personaTypes);
  const previewBeat = useRunStore((state) => state.previewBeat);
  const previewFile = useRunStore((state) => state.previewFile);
  const executing = useRunStore((state) => state.pending !== null || state.hold !== null);
  const [expanded, setExpanded] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const selectedBeat =
    !executing && previewFile === (scenario?.filename ?? null) && previewBeat !== null
      ? previewBeat
      : null;

  const preview = useMemo(() => {
    if (!scenario) return null;
    const { messages } = scenario;
    const index =
      selectedBeat === null ? nextIndex(messages) : beatPreviewIndex(messages, selectedBeat);
    const total = runProgress(messages).total;
    const beatNumber = selectedBeat === null ? null : selectedBeat + 1;
    if (index < 0) return { message: null, onboarding: null, channel: '', total, beatNumber };
    const message = messages[index]!;
    return {
      message,
      onboarding: onboardingStep(messages, index),
      channel: beatRoute(message, messages).channel,
      total,
      beatNumber,
    };
  }, [scenario, selectedBeat]);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const content = body?.firstElementChild;
    if (!body || !content) {
      setTruncated(false);
      return;
    }
    const measure = () => setTruncated(content.scrollHeight > body.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    observer.observe(content);
    return () => observer.disconnect();
  }, [preview]);

  const names = buildSlackNames(mentionNames, scenario?.metadata.channels);

  if (status === 'error' && !scenario) {
    return (
      <p className={styles.error} role="alert">
        <Icon name="info" size="sm" />
        {t('messagePreview.error', { message: error ?? '' })}
      </p>
    );
  }

  if (!preview) {
    return (
      <p className={styles.state} aria-busy="true">
        {t('messagePreview.loading')}
      </p>
    );
  }

  const { message, onboarding, channel, total, beatNumber } = preview;

  if (!message) {
    return (
      <p className={styles.state}>
        <Icon name="check" size="sm" />
        {t('messagePreview.completed')}
      </p>
    );
  }

  const author = onboarding?.table ?? message;
  const name = senderDisplayName(author.username || author.user || t('messagePreview.unknownSender'));
  const role = author.user ? personaTypes[author.user] : undefined;
  const roleLabel =
    role === 'app' ? t('timeline.role.app') : role === 'agent' ? t('timeline.role.agent') : role;
  const delay = message.delay ?? 0;
  const hasDelay = delay > 0;
  const channelLabel = channel ? t('messagePreview.channel', { channel }) : undefined;
  const showOnboardingUpdate = !!onboarding && message.type === 'onboarding_advance';
  const bodyClassName = classNames(styles.body, truncated && styles.truncated);
  const body = <MessageBody message={message} onboarding={onboarding} names={names} />;

  return (
    <article className={styles.card} aria-label={t('messagePreview.label')}>
      <header className={styles.header}>
        <span className={styles.avatar} style={{ background: getAvatarColor(name) }} aria-hidden>
          {name.charAt(0).toUpperCase()}
        </span>
        <div className={styles.meta}>
          <div className={styles.titleLine}>
            <span className={styles.name}>{name}</span>
            {role && <Badge color="neutral">{roleLabel}</Badge>}
            {hasDelay && (
              <span className={styles.delay}>
                <Icon name="clock" size="sm" />
                {t('messagePreview.delay', { seconds: delay })}
              </span>
            )}
          </div>
          {selectedBeat !== null && (
            <span className={styles.channel}>
              {beatNumber == null
                ? t('timeline.historyHint')
                : t('runner.previewTitle', { current: beatNumber, total })}
            </span>
          )}
          {channelLabel && <span className={styles.channel}>{channelLabel}</span>}
          {showOnboardingUpdate && (
            <span className={styles.channel}>{t('messagePreview.onboardingUpdate')}</span>
          )}
        </div>
      </header>

      <div ref={bodyRef} className={bodyClassName}>
        <div>{body}</div>
      </div>

      {truncated && (
        <footer className={styles.footer}>
          <span className={styles.truncatedLabel}>{t('messagePreview.truncated')}</span>
          <Button fullWidth leadingIcon="expand" onClick={() => setExpanded(true)}>
            {t('messagePreview.viewFull')}
          </Button>
        </footer>
      )}

      {expanded && <Modal
        open
        onClose={() => setExpanded(false)}
        title={name}
        description={channelLabel}
        footer={
          <Button variant="outlined" onClick={() => setExpanded(false)}>
            {t('common.close')}
          </Button>
        }
      >
        {body}
      </Modal>}
    </article>
  );
};

export default MessagePreview;
