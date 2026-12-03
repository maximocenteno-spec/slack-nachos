import { editableMessage } from '../../../domain/messageDraft';
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ScenarioMessage } from '@shared/types';
import { buildIdToPersona } from '../../../domain/format';
import { useEditDraftStore } from '../../../stores/editDraftStore';
import { LiveMessagePreview } from '../../run/inspector/LiveMessagePreview';

/**
 * The Preview tab (Ticket 008, E3 / spec §7.2). Renders the currently selected
 * DRAFT message exactly as it will appear in the demo, reusing the Run screen's
 * `LiveMessagePreview` (and, through it, the shared preview parts + the
 * thinking-block card). It is a PURE render of draft content: it never sends,
 * executes, or advances the Run position, and never contacts Slack.
 *
 * Selection is read from `editDraftStore.selectedMessageId`; the rendered result
 * updates after a 300 ms debounce while editing so keystrokes don't thrash the
 * preview. It surfaces the four required states: empty (nothing selected),
 * loading (debouncing a fresh selection), unsupported-type, and error.
 */

/** Types `LiveMessagePreview` knows how to draw. Anything else is "unsupported". */
const SUPPORTED_TYPES = new Set([
  '',
  'message',
  'simple',
  'block',
  'question',
  'button',
  'invite',
  'await_mention',
  'onboarding_table',
  'image',
]);

function isSupportedType(step: ScenarioMessage): boolean {
  const type = step.type ?? '';
  if (type.startsWith('code_channel_')) return true;
  return SUPPORTED_TYPES.has(type);
}

/**
 * Catches any render error thrown by the preview subtree and shows the preview's
 * own error state instead of tearing down the inspector. A malformed draft
 * message (E4 can introduce these mid-edit) never crashes Edit Mode.
 */
class PreviewErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode; resetKey: unknown },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prev: { resetKey: unknown }) {
    // A new selection / edit clears a prior error so a good message can render.
    if (prev.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export interface EditPreviewPanelProps {
  /** Debounce window in ms; spec §7.2 calls for ~300 ms. Overridable for tests. */
  debounceMs?: number;
}

export function EditPreviewPanel({ debounceMs = 120 }: EditPreviewPanelProps) {
  const draft = useEditDraftStore((s) => s.draft);
  const selectedId = useEditDraftStore((s) => s.selectedMessageId);

  // The live selection (new object on every draft mutation — drives the debounce).
  const selectedStep = useMemo<ScenarioMessage | null>(() => {
    if (!draft || selectedId == null) return null;
    return editableMessage(draft, selectedId) ?? null;
  }, [draft, selectedId]);

  // The debounced snapshot actually handed to the renderer.
  const [deferred, setDeferred] = useState<{ id: number | string; step: ScenarioMessage } | null>(
    null,
  );
  const prevId = useRef<number | string | null>(null);

  useEffect(() => {
    if (selectedId == null || !selectedStep) {
      setDeferred(null);
      prevId.current = null;
      return;
    }
    prevId.current = selectedId;
    const timer = setTimeout(() => {
      // Snapshot so a later edit can't mutate what the preview is drawing.
      setDeferred({ id: selectedId, step: structuredClone(selectedStep) });
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [selectedStep, selectedId, debounceMs]);

  const personaTypes = draft?.metadata?.personaTypes ?? {};
  const mentionNames = draft?.metadata?.userNames ?? {};
  const userNames = draft?.metadata?.userNames ?? {};
  const idToPersona = useMemo(
    () => buildIdToPersona(draft?.metadata?.userIds),
    [draft?.metadata?.userIds],
  );
  const interactivity = !!draft?.metadata?.interactivity;

  // --- state resolution ----------------------------------------------------
  // Empty: nothing selected.
  if (selectedId == null) {
    return (
      <div className="sdc-edit-preview">
        <LiveMessagePreview
          step={null}
          personaTypes={personaTypes}
          mentionNames={mentionNames}
          userNames={userNames}
          idToPersona={idToPersona}
        />
      </div>
    );
  }

  // Unsupported type: a message shape the preview has no renderer for.
  if (selectedStep && !isSupportedType(selectedStep)) {
    return (
      <div className="sdc-edit-preview">
        <LiveMessagePreview
          step={null}
          personaTypes={personaTypes}
          mentionNames={mentionNames}
          userNames={userNames}
          idToPersona={idToPersona}
          status="error"
          errorMessage={`No preview renderer for “${selectedStep.type}” messages yet.`}
        />
      </div>
    );
  }

  // Loading: a fresh selection is still inside its debounce window.
  const ready = deferred && deferred.id === selectedId;
  if (!ready) {
    return (
      <div className="sdc-edit-preview">
        <LiveMessagePreview
          step={null}
          personaTypes={personaTypes}
          mentionNames={mentionNames}
          userNames={userNames}
          idToPersona={idToPersona}
          status="loading"
        />
      </div>
    );
  }

  // Ready: draw the debounced snapshot, guarded by the error boundary.
  const errorFallback = (
    <LiveMessagePreview
      step={null}
      personaTypes={personaTypes}
      mentionNames={mentionNames}
      userNames={userNames}
      idToPersona={idToPersona}
      status="error"
      errorMessage="This message couldn’t be previewed. Check its content and try again."
    />
  );

  return (
    <div className="sdc-edit-preview">
      <PreviewErrorBoundary fallback={errorFallback} resetKey={deferred.step}>
        <LiveMessagePreview
          step={deferred.step}
          personaTypes={personaTypes}
          mentionNames={mentionNames}
          userNames={userNames}
          idToPersona={idToPersona}
          interactivity={interactivity}
        />
      </PreviewErrorBoundary>
    </div>
  );
}
