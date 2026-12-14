import { useShellStore } from "../../../stores/shellStore";
import { senderDisplayName } from "../../../utils/senderDisplay";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { runService } from "../../../services/runService";
import { useRunStore } from "../../../stores/runStore";
import Badge from "../../common/Badge/Badge";
import Avatar from "../../common/Avatar/Avatar";
import Button from "../../common/buttons/Button/Button";
import RunProgress from "../RunProgress/RunProgress";
import RunnerNavigation from "./RunnerNavigation";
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
  const optionsRef = useRef<HTMLDetailsElement>(null);
  const sendAutomatically = useRunStore((s) => s.sendAutomatically);
  const setSendAutomatically = useRunStore((s) => s.setSendAutomatically);
  const { progress, onPreview } = model;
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

  useEffect(() => {
    if (!presenter && sendAutomatically && !model.executing && (model.error || !progress.next)) setSendAutomatically(false);
  }, [presenter, sendAutomatically, model.executing, model.error, progress.next, setSendAutomatically]);

  const toggleAutoPlay = () => {
    if (sendAutomatically) { runService.pausePlayback(); return; }
    onPreview(null);
    void runService.playAutomatically();
  };
  const autoPlayDisabled = !sendAutomatically && (!progress.next || (model.executing && model.pending !== 'next'));
  const statusBadge = <Badge className="floating-runner-status" data-tone={model.status.color} color={model.status.color} dot={!sending} role="status" aria-live="polite" aria-atomic="true">
              {sending && <span className="floating-runner-status-spinner" aria-hidden="true" />}
              {model.status.label}
            </Badge>;

  const runner = (
    <section className={`floating-runner${presenter ? '' : ' floating-runner--developer'}`} aria-label="Playback controls">
      <div className="floating-runner-row">
        <div className="floating-runner-context">
          {presenter ? <>
          <div className="floating-runner-label">
            <span>{progress.next ? "UP NEXT" : "PLAYBACK"}</span>
            {statusBadge}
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
          </> : <>
            <div className="floating-runner-position">
              <div className="developer-runner-status">{statusBadge}{playbackStage && <span className="floating-runner-update" role="status">{t('runner.update', { current: playbackStage.current, total: playbackStage.total })}</span>}</div>
              <strong data-current-step={progress.current >= 0 || undefined}>{model.positionLabel}</strong>
            </div>
          </>}
        </div>
        <div className="floating-runner-actions">
          <div className="floating-runner-primary">
            <SendNextButton model={model} hideIconWhileSending />
            {!presenter && <Button className="floating-runner-autoplay" variant="outlined" leadingIcon={sendAutomatically ? 'pause' : 'play'}
              aria-pressed={sendAutomatically} disabled={autoPlayDisabled} title={sendAutomatically ? 'Pause after the current send' : 'Play the demo automatically'}
              onClick={toggleAutoPlay}>{sendAutomatically ? 'Pause' : 'Auto-play'}</Button>}
            {presenter && <details className="floating-runner-options" ref={optionsRef}>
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
                <small>
                  {presenter
                    ? "Space to send · ⌘Z to undo"
                    : "Select a timeline message to preview it. Playback continues from the current message."}
                </small>
              </div>
            </details>}
          </div>
        </div>
      </div>
      {presenter && <div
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
      </div>}
      {model.errorMessage && (
        <p className="floating-runner-error" role="alert">
          {model.errorMessage}
        </p>
      )}
    </section>
  );

  return presenter ? runner : (
    <div className="developer-runner-shell">
      <RunnerNavigation><div className="developer-runner-secondary-controls"><UndoButton model={model} short compact /><SkipButton model={model} alwaysVisible compact /></div></RunnerNavigation>
      {runner}
    </div>
  );
}
