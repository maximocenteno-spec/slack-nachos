import type { ReactNode } from 'react';
import { emojify } from '../../../domain/format';

/**
 * Minimal Slack mrkdwn → React for the preview: `<url|label>` links, `*bold*`,
 * `_italic_`, `` `code` `` and `:shortcode:` emoji — plus, in `MrkdwnBlocks`,
 * the line-level structure Slack renders: `• ` / `- ` bullet lists, `> ` quotes
 * and line breaks.
 *
 * Everything lands as React nodes rather than an HTML string, so scenario text —
 * which is authored by hand and can contain anything — can never inject markup
 * into the panel.
 */

let keySeed = 0;
const nextKey = () => `mk-${keySeed++}`;

/** Bold / italic / emoji inside one non-link, non-code segment. */
function styleText(segment: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /\*([^*\n]+)\*|(^|[\s(])_([^_\n]+)_/g;
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(segment)) !== null) {
    out.push(emojify(segment.slice(last, match.index)));
    if (match[1] != null) {
      out.push(<strong key={nextKey()}>{emojify(match[1])}</strong>);
    } else {
      out.push(match[2]);
      out.push(<em key={nextKey()}>{emojify(match[3] as string)}</em>);
    }
    last = pattern.lastIndex;
  }
  out.push(emojify(segment.slice(last)));
  return out;
}

/** Inline `code` is literal in Slack — nothing inside it is formatted. */
function styleSegment(segment: string): ReactNode[] {
  const out: ReactNode[] = [];
  const code = /`([^`\n]+)`/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = code.exec(segment)) !== null) {
    out.push(...styleText(segment.slice(last, match.index)));
    out.push(
      <code key={nextKey()} className="msg-code">
        {match[1]}
      </code>,
    );
    last = code.lastIndex;
  }
  out.push(...styleText(segment.slice(last)));
  return out;
}

/**
 * Link syntax uses angle brackets, so links are parsed on the raw text first and
 * the segments between them are styled afterwards. (Resolve `<@U…>` mentions
 * with `formatMentions` before rendering, or they read as links.)
 */
export function renderMrkdwn(text: string | undefined | null): ReactNode[] {
  const source = String(text ?? '');
  const out: ReactNode[] = [];
  const links = /<([^>|]+)(?:\|([^>]+))?>/g;
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = links.exec(source)) !== null) {
    out.push(...styleSegment(source.slice(last, match.index)));
    const url = match[1] as string;
    out.push(
      <a key={nextKey()} href={url} className="msg-link" target="_blank" rel="noopener">
        {styleSegment(match[2] || url)}
      </a>,
    );
    last = links.lastIndex;
  }
  out.push(...styleSegment(source.slice(last)));
  return out;
}

export const Mrkdwn = ({ text }: { text?: string | null }) => <>{renderMrkdwn(text)}</>;

const BULLET = /^\s*[•\-*]\s+/;
const QUOTE = /^(&gt;|>)\s?/;

/**
 * Block-level mrkdwn: consecutive bullet lines become a list, `> ` lines a quote,
 * other lines are kept with their line breaks. Inline formatting via renderMrkdwn.
 */
export function MrkdwnBlocks({ text, className }: { text?: string | null; className?: string }) {
  const lines = String(text ?? '').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (BULLET.test(line) && !/^\*[^*\s]/.test(line.trimStart())) {
      const items: string[] = [];
      while (i < lines.length && BULLET.test(lines[i]!) && !/^\*[^*\s]/.test(lines[i]!.trimStart())) {
        items.push(lines[i]!.replace(BULLET, ''));
        i++;
      }
      blocks.push(
        <ul key={nextKey()} className="msg-list">
          {items.map((item) => (
            <li key={nextKey()}>{renderMrkdwn(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }
    if (QUOTE.test(line)) {
      const quoted: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i]!)) {
        quoted.push(lines[i]!.replace(QUOTE, ''));
        i++;
      }
      blocks.push(
        <blockquote key={nextKey()} className="msg-quote">
          {quoted.map((q, n) => (
            <span key={nextKey()}>
              {n > 0 ? <br /> : null}
              {renderMrkdwn(q)}
            </span>
          ))}
        </blockquote>,
      );
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && !BULLET.test(lines[i]!) && !QUOTE.test(lines[i]!)) {
      para.push(lines[i]!);
      i++;
    }
    // Slack keeps blank lines; collapse runs of them to one paragraph gap.
    const content = para.join('\n').replace(/^\n+|\n+$/g, '');
    if (content) {
      blocks.push(
        <p key={nextKey()} className="msg-para">
          {content.split('\n').map((l, n) => (
            <span key={nextKey()}>
              {n > 0 ? <br /> : null}
              {renderMrkdwn(l)}
            </span>
          ))}
        </p>,
      );
    }
  }
  return <div className={['msg-blocks', className].filter(Boolean).join(' ')}>{blocks}</div>;
}
