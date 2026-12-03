import type { ReactNode } from 'react';
import { emojify } from '../../../../../../utils/messageText';
import type { SlackNames } from '../../../../../../utils/slackNames';
import styles from './MessageBody.classes';

// Slack mrkdwn: <link|label>, <@user>, <#channel>, <!here>, *bold*, _italic_, ~strike~, `code`.
const TOKEN =
  /<([@#!]?)([^>|]+)(?:\|([^>]+))?>|\*([^*\n]+)\*|(^|[\s(])_([^_\n]+)_|~([^~\n]+)~|`([^`\n]+)`/g;

interface RenderOptions {
  /** Links render as plain styled text, for rows that are themselves clickable. */
  inline?: boolean;
}

export const renderMrkdwn = (
  text: string,
  names: SlackNames,
  options: RenderOptions = {},
): ReactNode[] => {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;

  for (const match of text.matchAll(TOKEN)) {
    const [whole, sigil, target, label, bold, lead, italic, strike, code] = match;
    out.push(emojify(text.slice(last, match.index)));
    last = match.index + whole.length;

    if (target !== undefined) {
      if (sigil === '@') {
        out.push(
          <span key={key++} className={`${styles.mention} slack-mention`}>
            @{label ?? names.mentionNames[target] ?? target}
          </span>,
        );
      } else if (sigil === '#') {
        out.push(
          <span key={key++} className={styles.mention}>
            #{label ?? names.channelNames[target] ?? target}
          </span>,
        );
      } else if (sigil === '!') {
        out.push(
          <span key={key++} className={`${styles.mention} slack-mention`}>
            @{label ?? target}
          </span>,
        );
      } else if (options.inline) {
        out.push(
          <span key={key++} className={styles.link}>
            {emojify(label ?? target)}
          </span>,
        );
      } else {
        out.push(
          <a key={key++} className={styles.link} href={target} target="_blank" rel="noopener">
            {emojify(label ?? target)}
          </a>,
        );
      }
    } else if (bold !== undefined) {
      out.push(<strong key={key++}>{renderMrkdwn(bold, names, options)}</strong>);
    } else if (italic !== undefined) {
      out.push(lead, <em key={key++}>{renderMrkdwn(italic, names, options)}</em>);
    } else if (strike !== undefined) {
      out.push(<s key={key++}>{renderMrkdwn(strike, names, options)}</s>);
    } else if (code !== undefined) {
      out.push(
        <code key={key++} className={styles.code}>
          {code}
        </code>,
      );
    }
  }

  out.push(emojify(text.slice(last)));
  return out;
};

/** A message body on one line: formatting kept, raw markers hidden, newlines collapsed. */
export const InlineMrkdwn = ({ text, names }: { text: string; names: SlackNames }) => (
  <>
    {renderMrkdwn(
      text
        .split('\n')
        .map((line) => line.replace(/^(>|&gt;)\s?/, ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim(),
      names,
      { inline: true },
    )}
  </>
);

// Lines starting with ">" are block quotes in Slack.
const Mrkdwn = ({ text, names }: { text: string; names: SlackNames }) => (
  <>
    {text.split('\n').map((line, index, lines) => {
      const quote = /^(>|&gt;)\s?/.exec(line);
      const end = index < lines.length - 1 ? '\n' : '';
      return quote ? (
        <span key={index} className={styles.quoteLine}>
          {renderMrkdwn(line.slice(quote[0].length), names)}
        </span>
      ) : (
        <span key={index}>
          {renderMrkdwn(line, names)}
          {end}
        </span>
      );
    })}
  </>
);

export default Mrkdwn;
