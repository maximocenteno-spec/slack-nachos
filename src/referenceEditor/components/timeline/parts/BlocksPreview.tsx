import type { ScenarioMessage, SlackBlock } from '@shared/types';
import { emojify } from '../../../domain/format';
import { Mrkdwn } from './Mrkdwn';

/**
 * A `type: "block"` message rendered as a likeness of Slack: section body, muted
 * context line, button pills, divider. Anything else in the payload is passed
 * over — the preview is a rehearsal aid, not a Block Kit renderer.
 */

const buttonClass = (style?: string): string =>
  style === 'primary' ? 'msg-btn-primary' : style === 'danger' ? 'msg-btn-danger' : 'msg-btn-default';

function Block({ block }: { block: SlackBlock }) {
  if (block.type === 'section' && block.text) {
    return (
      <div className="msg-block-section">
        <Mrkdwn text={block.text.text} />
      </div>
    );
  }

  if (block.type === 'context') {
    const text = (block.elements || []).map((e: any) => e.text || '').join(' ');
    return (
      <div className="msg-block-context">
        <Mrkdwn text={text} />
      </div>
    );
  }

  if (block.type === 'actions') {
    return (
      <div className="msg-block-actions">
        {(block.elements || [])
          .filter((element: any) => element?.type === 'button')
          .map((element: any, index: number) => (
            <span key={index} className={`msg-btn-pill ${buttonClass(element.style)}`}>
              {emojify(element.text?.text || 'Button')}
            </span>
          ))}
      </div>
    );
  }

  if (block.type === 'divider') return <div className="msg-block-divider" />;
  return null;
}

export function BlocksPreview({ step }: { step: ScenarioMessage }) {
  if (!Array.isArray(step.blocks) || !step.blocks.length) return null;
  return (
    <div className="msg-blocks">
      {step.blocks.map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </div>
  );
}
