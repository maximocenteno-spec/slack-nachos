import { useShellStore } from '../../../../stores/shellStore';

export default function PreviewToggle({ showLabel = false }: { showLabel?: boolean }) {
  const open = useShellStore(s => s.conversationPreviewOpen);
  const setOpen = useShellStore(s => s.setConversationPreviewOpen);
  return <label className="workspace-preview-toggle">
    {showLabel && <span>Conversation preview</span>}
    <input id={showLabel ? "conversation-preview-toggle" : undefined} type="checkbox" role="switch"
      aria-label="Conversation preview" aria-controls="presenter-conversation-panel" checked={open}
      onChange={event => {
        const next = event.target.checked;
        setOpen(next);

      }} />
  </label>;
}
