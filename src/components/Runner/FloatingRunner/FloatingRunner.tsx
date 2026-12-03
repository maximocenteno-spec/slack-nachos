import { useShellStore } from "../../../stores/shellStore";
import { senderDisplayName } from "../../../utils/senderDisplay";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { nextIndex } from "@shared/rules";
import { runService } from "../../../services/runService";
import { useRunStore } from "../../../stores/runStore";
import Badge from "../../common/Badge/Badge";
import Avatar from "../../common/Avatar/Avatar";
import Toggle from "../../common/Toggle/Toggle";
import JumpForm from "../JumpForm/JumpForm";
import StartFromModal from "../StartFromModal/StartFromModal";
import RunProgress from "../RunProgress/RunProgress";
import {
  SendNextButton,
  SkipButton,
  UndoButton,
  SEND_BUTTON_ID,
} from "../RunnerButtons/RunnerButtons";
import { isSendingAction, getRoute } from "../runnerView";
import { beatRoute, isOnboardingBeat } from "../../../utils/run";
import type { RunnerModel } from "../useRunnerModel";
import "./floatingRunner.css";

export default function FloatingRunner({
  model,
  presenter,
}: {
  model: RunnerModel;
  presenter: boolean;
}) {
  const { t } = useTranslation();
  const conversationPreview = useShellStore(s => s.conversationPreviewOpen) && presenter;
  const [startFromBeat, setStartFromBeat] = useState<number | null>(null);
  const optionsRef = useRef<HTMLDetailsElement>(null);
  const sendAutomatically = useRunStore((s) => s.sendAutomatically);
  const setSendAutomatically = useRunStore((s) => s.setSendAutomatically);
  const { progress, messages, onPreview } = model;
  const sending = isSendingAction(model.pending);
  const playbackRoute = getRoute(progress, null, t);
  const route = progress.next ? beatRoute(progress.next, progress.heads) : null;
  const senderName = senderDisplayName(route?.sender ?? '');
  const playbackStage = isOnboardingBeat(progress.next)
    ? progress.stages[progress.current]
    : null;


  useEffect(() => {
    if (presenter)
      document.getElementById(SEND_BUTTON_ID)?.focus({ preventScroll: true });
  }, [presenter]);

  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !optionsRef.current?.contains(event.target) &&
        optionsRef.current
      )
        optionsRef.current.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && optionsRef.current?.open) {
        optionsRef.current.open = false;
        optionsRef.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  const runStartFrom = (beat: number, clearMessages: boolean) => {
    const stepId = progress.heads[beat]?.id;
    if (stepId == null) return;
    onPreview(null);
    void runService.startFrom(stepId, beat, clearMessages);
  };
  const startFrom = (beat: number) => {
    const start = messages.indexOf(progress.heads[beat]!);
    const next = nextIndex(messages);
    if (
      (next === -1 || start < next) &&
      messages.slice(start).some((m) => m.displayed)
    )
      setStartFromBeat(beat);
    else runStartFrom(beat, false);
  };

  return (
    <section className="floating-runner" aria-label="Playback controls">
      <div className="floating-runner-row">
        <div className="floating-runner-context">
          <div className="floating-runner-label">
            <span>{progress.next ? "UP NEXT" : "PLAYBACK"}</span>
            <Badge className="floating-runner-status" data-tone={model.status.color} color={model.status.color} dot={!sending} role="status" aria-live="polite" aria-atomic="true">
              {sending && <span className="floating-runner-status-spinner" aria-hidden="true" />}
              {model.status.label}
            </Badge>
          </div>
          <div className="floating-runner-position">
            <strong data-current-step={progress.current >= 0 || undefined}>{model.positionLabel}</strong>
            {conversationPreview && playbackStage && <span className="floating-runner-update" role="status">{t("runner.update", { current: playbackStage.current, total: playbackStage.total })}</span>}
          </div>
          <div className="floating-runner-details">
            {!conversationPreview && playbackStage && <span className="floating-runner-update" role="status">
              {t("runner.update", { current: playbackStage.current, total: playbackStage.total })}
            </span>}
          {playbackRoute && (
            route ? <div className="floating-runner-route floating-runner-destination">
              {senderName && <span className="floating-runner-sender"><Avatar name={senderName} size="sm" aria-hidden="true" /><span>{senderName}</span></span>}
              {senderName && route.channel && <span className="floating-runner-in">in</span>}
              {route.channel && <span className="floating-runner-channel">{route.channel}</span>}
            </div> : <span className="floating-runner-route">{playbackRoute}</span>
          )}
          </div>
        </div>
        <div className="floating-runner-actions">
          <div className="floating-runner-primary">
            <SendNextButton model={model} hideIconWhileSending />
            <details className="floating-runner-options" ref={optionsRef}>
              <summary
                aria-label="More playback controls"
                title="More playback controls"
              >
                <span className="floating-runner-dots" aria-hidden="true">
                  <span /><span /><span />
                </span>
              </summary>
              <div className="floating-runner-popover">
                <strong>Playback options</strong>
                <div className="floating-runner-menu-actions" onClick={(event) => {
                  if ((event.target as HTMLElement).closest("button:not(:disabled)")) {
                    if (optionsRef.current) optionsRef.current.open = false;
                    optionsRef.current?.querySelector("summary")?.focus();
                  }
                }}>
                  <UndoButton model={model} short />
                  <SkipButton model={model} />
                </div>
                {!presenter && (
                  <>
                    <JumpForm
                      total={progress.total}
                      previewing={model.activePreview !== null}
                      messageNumber={
                        model.preview == null ? null : model.preview + 1
                      }
                      jumpIndex={model.activePreview}
                      sending={isSendingAction(model.pending)}
                      disabled={model.executing}
                      onJump={onPreview}
                      onBack={() => onPreview(null)}
                      onStartFrom={startFrom}
                      canStartFrom={(beat) =>
                        progress.heads[beat]?.id != null &&
                        !progress.heads[beat]?.skip
                      }
                    />
                    <Toggle
                      label={t("runner.sendAutomatically")}
                      checked={sendAutomatically}
                      onChange={(event) =>
                        setSendAutomatically(event.target.checked)
                      }
                    />
                  </>
                )}
                <small>
                  {presenter
                    ? "Space to send · ⌘Z to undo"
                    : "Select a timeline message to preview it. Playback continues from Up next."}
                </small>
              </div>
            </details>
          </div>
        </div>
      </div>
      {!presenter && model.preview !== null && (
        <div className="floating-runner-preview-note">
          Previewing message {model.preview + 1}. Send next continues from the
          playback position.
          <button onClick={() => onPreview(null)}>Back to current</button>
        </div>
      )}
      <div
        className="floating-runner-progress"
        aria-label={`${progress.sent} of ${progress.total} messages sent`}
      >
        <RunProgress
          sent={progress.sent}
          beats={progress.beats}
          previewed={model.activePreview}
          partFill={model.partFill}
          hideCount
        />
      </div>
      {model.errorMessage && (
        <p className="floating-runner-error" role="alert">
          {model.errorMessage}
        </p>
      )}
      {startFromBeat !== null && (
        <StartFromModal
          open
          beat={startFromBeat + 1}
          onClose={() => setStartFromBeat(null)}
          onConfirm={(clear) => {
            setStartFromBeat(null);
            runStartFrom(startFromBeat, clear);
          }}
        />
      )}
    </section>
  );
}
