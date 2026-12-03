import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useRunStore } from "../../../stores/runStore";
import { useScenarioStore } from "../../../stores/scenarioStore";
import { useShellStore } from "../../../stores/shellStore";
import Runner from "../../Runner/Runner";
import Timeline from "../../Timeline/Timeline";
import WorkspaceQuickGuide from "../../common/WorkspaceQuickGuide";
import HeaderQuickGuide from "../../common/HeaderQuickGuide";
import RunQuickGuide from "./RunQuickGuide/RunQuickGuide";

const RunPage = () => {
  const filename = useScenarioStore((state) => state.scenario?.filename);
  const previewBeat = useRunStore((state) => state.previewBeat);
  const previewFile = useRunStore((state) => state.previewFile);
  const previewRequest = useRunStore((state) => state.previewRequest);
  const setPreviewState = useRunStore((state) => state.setPreview);
  const presenterMode = useShellStore((state) => state.presenterMode);
  const rootRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const [guideOpen, setGuideOpen] = useState(() => {
    try { return localStorage.getItem('slack-control-panel-v2.run-guide-dismissed') !== 'true'; } catch { return true; }
  });
  const openGuide = () => {
    setGuideOpen(true);
    try { localStorage.removeItem('slack-control-panel-v2.run-guide-dismissed'); } catch { /* Session state still works. */ }
    requestAnimationFrame(() => document.getElementById('run-quick-guide')?.scrollIntoView({ block: 'start', behavior: 'auto' }));
  };
  const dismissGuide = () => {
    setGuideOpen(false);
    try { localStorage.setItem('slack-control-panel-v2.run-guide-dismissed', 'true'); } catch { /* Session state still works. */ }
    requestAnimationFrame(() => document.getElementById('run-quick-guide-toggle')?.focus({ preventScroll: true }));
  };
  const [dock, setDock] = useState({ left: 0, width: 0, height: 140 });
  const preview = previewFile === (filename ?? null) ? previewBeat : null;
  const setPreview = useCallback(
    (beat: number | null) => {
      setPreviewState(beat, beat === null ? null : (filename ?? null));
    },
    [filename, setPreviewState],
  );
  const variant = presenterMode ? "presenter" : "default";

  // Align the floating bar with the timeline column, including when the inspector
  // appears or the viewport changes. Reserve room for its actual wrapped height.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const bar = dockRef.current;
    if (!root || !bar) return;
    const measure = () => {
      const bounds = root.getBoundingClientRect();
      const width = Math.min(bounds.width, 1100);
      const next = {
        left: bounds.left + (bounds.width - width) / 2,
        width,
        height: bar.getBoundingClientRect().height,
      };
      setDock((current) =>
        current.left === next.left &&
        current.width === next.width &&
        current.height === next.height
          ? current
          : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(bar);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [filename, presenterMode]);

  return (
    <div
      className="run-page-floating"
      ref={rootRef}
      style={{ paddingBottom: dock.height + 42 }}
    >
      <HeaderQuickGuide targetId="timeline-quick-guide-slot" id="run-quick-guide-toggle" guideId="run-quick-guide" open={guideOpen} onOpen={openGuide} onClose={dismissGuide} />
      {guideOpen && <WorkspaceQuickGuide><RunQuickGuide onDismiss={dismissGuide} /></WorkspaceQuickGuide>}
      <Timeline
        guideOpen={guideOpen}
        stickyRef={dockRef}
        preview={preview}
        previewRequest={previewRequest}
        variant={variant}
      />
      <div
        className="run-playback-dock"
        ref={dockRef}
        data-runner-dock
        style={{
          left: dock.left,
          width: dock.width,
          visibility: dock.width ? "visible" : "hidden",
        }}
      >
        <Runner preview={preview} onPreview={setPreview} variant={variant} />
      </div>
    </div>
  );
};

export default RunPage;
