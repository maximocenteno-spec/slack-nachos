import QuickGuideStepIllustration from '../../../common/QuickGuideStepIllustration';
import Icon from '../../../common/Icon/Icon';
import './runQuickGuide.css';

export default function RunQuickGuide({ onDismiss }: { onDismiss: () => void }) {
  return <section className="run-quick-guide" id="run-quick-guide" aria-labelledby="run-guide-title">
    <header className="run-quick-guide-heading">
      <div className="quick-guide-intro"><h2 id="run-guide-title">Run your demo</h2></div>
      <button type="button" onClick={onDismiss} aria-label="Dismiss quick guide">Dismiss<Icon name="close" size="sm" /></button>
    </header>
    <ol className="run-quick-guide-steps">
      <li><QuickGuideStepIllustration step="choose" /><div className="quick-guide-step-copy"><span className="run-guide-number" aria-hidden="true">1</span><div><h3>Check your demo</h3><p>Confirm the demo name above. Use <strong>Demos</strong> or click the name to switch.</p></div></div></li>
      <li><QuickGuideStepIllustration step="preview" /><div className="quick-guide-step-copy"><span className="run-guide-number" aria-hidden="true">2</span><div><h3>Preview the conversation</h3><p>In Presenter mode, turn on <strong>Conversation preview</strong> to follow messages as they’re sent.</p></div></div></li>
      <li><QuickGuideStepIllustration step="advance" /><div className="quick-guide-step-copy"><span className="run-guide-number" aria-hidden="true">3</span><div><h3>Advance the demo</h3><p>Use <strong>Send next message</strong> in the floating bar. Chained messages follow automatically.</p></div></div></li>
    </ol>
    <div className="run-quick-guide-tip"><Icon name="keyboard" size="sm" /><p><strong>Typed live in Slack:</strong> Send next skips these steps. The demo driver types them directly in Slack.</p></div>
  </section>;
}
