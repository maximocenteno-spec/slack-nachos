import QuickGuideStepIllustration from '../../../components/common/QuickGuideStepIllustration';
import { Icon } from '../ui';
import '../../../components/pages/RunPage/RunQuickGuide/runQuickGuide.css';

export default function EditQuickGuide({ onDismiss }: { onDismiss: () => void }) {
  return <section className="run-quick-guide" id="edit-quick-guide" aria-labelledby="edit-guide-title">
    <header className="run-quick-guide-heading">
      <div className="quick-guide-intro"><h2 id="edit-guide-title">Build your demo</h2></div>
      <button type="button" onClick={onDismiss} aria-label="Dismiss editing quick guide">Dismiss<Icon name="close" size="sm" /></button>
    </header>
    <ol className="run-quick-guide-steps">
      <li><QuickGuideStepIllustration step="edit" /><div className="quick-guide-step-copy"><span className="run-guide-number" aria-hidden="true">1</span><div><h3>Edit your messages</h3><p>Click a message’s pencil to change its text, sender, channel, or delay.</p></div></div></li>
      <li><QuickGuideStepIllustration step="arrange" /><div className="quick-guide-step-copy"><span className="run-guide-number" aria-hidden="true">2</span><div><h3>Arrange the timeline</h3><p>Click <strong>Reorder</strong> to drag messages into place, then <strong>Save order</strong> at the top. Use <strong>Add message</strong> or <strong>Add channel</strong> to expand the demo.</p></div></div></li>
      <li><QuickGuideStepIllustration step="save" /><div className="quick-guide-step-copy"><span className="run-guide-number" aria-hidden="true">3</span><div><h3>Save your changes</h3><p>Use <strong>Undo, Redo, Discard, or Save</strong> below the message you’re editing. Each card saves independently.</p></div></div></li>
    </ol>
    <div className="run-quick-guide-tip"><Icon name="eye" size="sm" /><p><strong>Preview as you edit.</strong> Select a message to see it in the preview panel. <strong>Demo tools</strong> in the top bar contains Import, Export, and Advanced JSON.</p></div>
  </section>;
}
