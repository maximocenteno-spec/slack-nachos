import type { ScenarioMessage } from '@shared/types';

/**
 * A Code Agent action (`code_channel_*`) rendered as a close likeness of its real
 * Slack surface — a thinking block, a session status line, or a canvas / diff /
 * view / create card — rather than a terse one-liner. The presenter is rehearsing
 * against this, so it has to look like what the audience will see.
 */

/** Header status, mirroring channel-properties.md: active | processing | suspended | closed. */
function StatusLabel({ status }: { status: unknown }) {
  const value = String(status || '').toLowerCase();
  if (value === 'processing') {
    return (
      <span className="cc-status cc-status-processing">
        <span className="cc-dot cc-dot-processing" aria-hidden="true" />
        Working
      </span>
    );
  }
  if (value === 'active') {
    return (
      <span className="cc-status cc-status-active">
        <span className="cc-dot" aria-hidden="true" />
        Active
      </span>
    );
  }
  if (value === 'suspended') return <span className="cc-status cc-status-muted">Suspended</span>;
  if (value === 'closed') return <span className="cc-status cc-status-muted">Closed</span>;
  return <span className="cc-status cc-status-muted">{String(status ?? '')}</span>;
}

/** The context-bar chips (repo / branch / …) along the top of a code channel. */
function Chips({ items }: { items: any }) {
  if (!Array.isArray(items) || !items.length) return null;
  return (
    <span className="cc-chips">
      {items.map((item: any, index: number) => (
        <span key={index} className="cc-chip">
          {item.label || item.key}
        </span>
      ))}
    </span>
  );
}

/**
 * The simulated "Thinking… → Thought for Ns" block a `code_channel_stream` posts.
 * Its plan steps are shown verbatim in a code font, so the preview says exactly
 * what the agent will appear to think.
 */
export function ThinkingBlock({ step }: { step: ScenarioMessage }) {
  const stream = step.stream || {};
  const mode = stream.taskDisplayMode || (stream.style === 'bullets' ? 'bullets' : 'plan');

  return (
    <div className="cc-think">
      <div className="cc-think-head">
        <span className="cc-think-badge">Thinking block</span>
        <span className="cc-think-mode">{mode}</span>
      </div>
      <div className="cc-mono">
        {(stream.steps || []).map((planStep, index) => {
          const done = String(planStep.status || '') === 'complete';
          return (
            <div key={index} className={done ? 'cc-step cc-step-done' : 'cc-step'}>
              <span className="cc-step-mark">{done ? '✓' : '•'}</span> {planStep.title || ''}
              {planStep.details ? (
                <div className="cc-step-detail">{String(planStep.details)}</div>
              ) : null}
            </div>
          );
        })}
      </div>
      {stream.finalMessage ? <div className="cc-final">↳ {stream.finalMessage}</div> : null}
    </div>
  );
}

export function CodeChannelPreview({ step }: { step: ScenarioMessage }) {
  switch (step.type) {
    case 'code_channel_create':
      return (
        <span className="cc-create-card">
          <span className="cc-create-badge">Slack code channel</span>
          <span className="cc-create-body">
            <span className="cc-create-icon">&lt;/&gt;</span>
            <span className="cc-create-text">
              <span className="cc-create-action">Creates a code channel</span>
              <span className="cc-create-name">{step.codeChannel?.name}</span>
            </span>
          </span>
        </span>
      );

    case 'code_channel_properties': {
      const status = step.properties?.status;
      const contextItems = (step.properties?.code_channel as any)?.context_bar_items;
      return (
        <span className="cc-props">
          {status ? (
            <>
              Session <StatusLabel status={status} />
            </>
          ) : (
            'Properties updated'
          )}
          <Chips items={contextItems} />
        </span>
      );
    }

    case 'code_channel_canvas':
      return (
        <span className="cc-card cc-canvas">
          📄 Canvas <span className="cc-card-title">{step.canvas?.title}</span>
        </span>
      );

    case 'code_channel_diff':
      return (
        <span className="cc-card cc-diff">
          🔀 Code diff{' '}
          <span className="cc-mono">
            {step.diff?.baseBranch || 'main'} → {step.diff?.headBranch || 'head'}
          </span>
        </span>
      );

    case 'code_channel_view':
      return (
        <span className="cc-card cc-view">
          🖥 Live preview <span className="cc-card-title">{step.view?.label || step.view?.viewKey}</span>
        </span>
      );

    case 'code_channel_stream':
      return <ThinkingBlock step={step} />;

    default:
      return <>{step.type}</>;
  }
}
