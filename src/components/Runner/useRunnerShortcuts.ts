import { useEffect } from "react";

const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.closest(
    'input:not([type="checkbox"]), textarea, select, [contenteditable="true"]',
  ) !== null;

const isSendKey = (key: string) =>
  key === " " || key === "Spacebar" || key === "ArrowRight";

interface RunnerShortcuts {
  presenter: boolean;
  canUndo: boolean;
  canSend: boolean;
  onUndo: () => void;
  onSend: () => void;
}

export const useRunnerShortcuts = ({
  presenter,
  canUndo,
  canSend,
  onUndo,
  onSend,
}: RunnerShortcuts) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTextField(event.target)) return;

      const isUndo =
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        event.key === "z";
      if (isUndo && canUndo) {
        event.preventDefault();
        onUndo();
        return;
      }

      if (!presenter || event.metaKey || event.ctrlKey || event.altKey) return;
      // Let Space activate secondary controls (including the options summary).
      // Only the Send button itself should use the global playback shortcut.
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('button, summary, a, [role="button"]') &&
        event.target.closest("button")?.id !== "runner-send-next"
      )
        return;
      if (!isSendKey(event.key) || !canSend) return;
      event.preventDefault();
      onSend();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [presenter, canUndo, canSend, onUndo, onSend]);
};
