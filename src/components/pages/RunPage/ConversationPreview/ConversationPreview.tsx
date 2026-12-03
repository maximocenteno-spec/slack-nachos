import { senderDisplayName } from '../../../../utils/senderDisplay';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getSentLog } from '../../../../api/undoApi';
import { useScenarioStore } from "../../../../stores/scenarioStore";
import { beatRoute } from "../../../../utils/run";
import { onboardingStep } from "../../../../utils/onboarding";
import { buildSlackNames } from "../../../../utils/slackNames";
import Avatar from "../../../common/Avatar/Avatar";
import Icon from "../../../common/Icon/Icon";
import MessageBody from "../RunRightPanel/MessagePreview/MessageBody/MessageBody";
import "./conversationPreview.css";

export default function ConversationPreview() {
  const scenario = useScenarioStore((s) => s.scenario);
  const mentionNames = useScenarioStore((s) => s.mentionNames);
  const personaTypes = useScenarioStore((s) => s.personaTypes);
  const [channel, setChannel] = useState("");
  const [follow, setFollow] = useState(true);
  const [sendOrder, setSendOrder] = useState<number[]>([]);
  useEffect(() => {
    let current = true;
    void getSentLog().then(entries => {
      if (current) setSendOrder(entries.map(entry => entry.id).filter(id => id != null));
    }).catch(() => { /* Displayed scenario state remains available if the log cannot load. */ });
    return () => { current = false; };
  }, [scenario]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const seenMessages = useRef<{ file: string | undefined; keys: Set<string> } | null>(null);
  const [arriving, setArriving] = useState<Set<string>>(() => new Set());
  const messages = scenario?.messages ?? [];
  const names = buildSlackNames(mentionNames, scenario?.metadata.channels);
  const model = useMemo(() => {
    const all = [
      ...(scenario?.history ?? []).map((message, index) => ({
        message,
        index,
        history: true,
      })),
      ...messages.map((message, index) => ({ message, index, history: false })),
    ];
    const channels = [
      ...new Set(
        all
          .map(({ message }) => beatRoute(message, messages).channel)
          .filter(Boolean),
      ),
    ];
    const sent = all.filter(
      ({ message }) =>
        message.displayed &&
        message.type !== "onboarding_advance" &&
        message.type !== "await_mention",
    );
    const order = new Map(sendOrder.map((id, index) => [id, index]));
    sent.sort((a, b) => {
      if (a.history !== b.history) return a.history ? -1 : 1;
      if (a.history) return a.index - b.index;
      return (order.get(a.message.id) ?? a.index) - (order.get(b.message.id) ?? b.index);
    });
    const next = messages.find((m) => !m.displayed && !m.skip);
    const latest = sent[sent.length - 1];
    return {
      channels,
      sent,
      latestChannel: latest
        ? beatRoute(latest.message, messages).channel
        : next
          ? beatRoute(next, messages).channel
          : channels[0],
      signature: all
        .filter((x) => x.message.displayed)
        .map((x) => `${x.history ? "h" : "m"}${x.message.id}`)
        .join(","),
    };
  }, [scenario, sendOrder]);

  // Establish a baseline on open; animate only newly sent live messages.
  useLayoutEffect(() => {
    const keys = new Set(model.sent.map(({ message, index, history }) => `${history ? 'h' : 'm'}${message.id ?? index}`));
    const previous = seenMessages.current;
    const fresh = previous && previous.file === scenario?.filename
      ? new Set([...keys].filter(key => key.startsWith('m') && !previous.keys.has(key)))
      : new Set<string>();
    seenMessages.current = { file: scenario?.filename, keys };
    setArriving(fresh);
    if (!fresh.size) return;
    const timer = setTimeout(() => setArriving(new Set()), 500);
    return () => clearTimeout(timer);
  }, [model.signature, scenario?.filename]);

  useEffect(() => {
    if (follow && model.latestChannel) setChannel(model.latestChannel);
  }, [model.signature, model.latestChannel, follow, scenario?.filename]);
  const activeChannel = model.channels.includes(channel)
    ? channel
    : model.latestChannel || model.channels[0] || "#general";
  const visible = model.sent.filter(
    ({ message }) => beatRoute(message, messages).channel === activeChannel,
  );
  const roots = visible.filter(
    (item) =>
      item.message.replyTo == null ||
      !visible.some(
        (parent) =>
          parent.history === item.history &&
          parent.message.id === item.message.replyTo,
      ),
  );

  useLayoutEffect(() => {
    if (follow && scrollRef.current)
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [model.signature, activeChannel, follow]);

  const renderMessage = (item: (typeof model.sent)[number]) => {
    const { message, index, history } = item;
    const author = senderDisplayName(message.username || message.user || "App", scenario?.metadata.userNames, message.user ? personaTypes[message.user] : undefined);
    const role = message.user ? personaTypes[message.user] : undefined;
    let onboarding = history ? null : onboardingStep(messages, index);
    if (!history && message.type === "onboarding_table") {
      let last = index;
      while (
        messages[last + 1]?.type === "onboarding_advance" &&
        messages[last + 1]?.displayed
      )
        last++;
      onboarding = onboardingStep(messages, last);
    }
    return (
      <article
        className="slack-preview-message"
        data-arriving={arriving.has(`${history ? "h" : "m"}${message.id ?? index}`) || undefined}
        key={`${history ? "h" : "m"}${message.id ?? index}`}
      >
        <Avatar name={author} size="md" />
        <div className="slack-preview-message-content">
          <header>
            <strong>{author}</strong>
            {role && (
              <span className="slack-preview-role">
                {role === "agent" ? "AGENT" : "APP"}
              </span>
            )}
            <small>{history ? "History" : `Message ${index + 1}`}</small>
          </header>
          <MessageBody
            message={message}
            onboarding={onboarding}
            names={names}
          />
        </div>
      </article>
    );
  };

  return (
    <section
      className="slack-conversation-preview"
      aria-label="Slack conversation preview"
    >
      <header className="slack-preview-heading">
        <div>
          <strong>Conversation preview</strong>
          <span>Messages as they are sent</span>
        </div>
      </header>
      <div
        className="slack-preview-channels"
        aria-label="Preview channels"
        role="tablist"
      >
        {model.channels.map((name) => (
          <button
            type="button"
            key={name}
            role="tab"
            aria-selected={activeChannel === name}
            aria-controls="slack-preview-conversation"
            onClick={() => {
              setChannel(name);
              setFollow(false);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="slack-preview-channel-heading">
        <strong>{activeChannel}</strong>
        <label>
          <input
            type="checkbox"
            checked={follow}
            onChange={(e) => setFollow(e.target.checked)}
          />
          Follow playback
        </label>
      </div>
      <div
        id="slack-preview-conversation"
        className="slack-preview-scroll"
        ref={scrollRef}
        role="tabpanel"
        aria-label={`${activeChannel} conversation`}
      >
        {roots.length === 0 ? (
          <div className="slack-preview-empty">
            <Icon name="reply" size="lg" />
            <strong>Your conversation will appear here</strong>
            <p>
              Send the next message to see it in this channel. History appears
              after it is set up.
            </p>
          </div>
        ) : (
          roots.map((item) => {
            const replies = visible.filter(
              (reply) =>
                reply.history === item.history &&
                reply.message.replyTo === item.message.id,
            );
            return (
              <div
                key={`${item.history ? "h" : "m"}${item.message.id ?? item.index}`}
              >
                {renderMessage(item)}
                {replies.length > 0 && (
                  <details className="slack-preview-thread" open>
                    <summary>
                      {replies.length}{" "}
                      {replies.length === 1 ? "reply" : "replies"}
                    </summary>
                    {replies.map(renderMessage)}
                  </details>
                )}
              </div>
            );
          })
        )}
      </div>
      <footer className="slack-preview-footer">
        <span className="slack-preview-dot" />
        {visible.length} {visible.length === 1 ? "message" : "messages"} ·
        Scenario preview
      </footer>
    </section>
  );
}
