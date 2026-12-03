import { useEffect, useRef, useState } from "react";
import DemoPickerModal from "../../DemoPicker/DemoPickerModal/DemoPickerModal";
import Icon from "../../common/Icon/Icon";
import QuickGuideIllustration from "../../common/QuickGuideIllustration";
import { useEditDraftStore } from "../../../referenceEditor/stores/editDraftStore";
import IconButton from "../../common/buttons/IconButton/IconButton";
import { scenarioStats } from "../../../utils/scenario";
import { useMatch, useNavigate } from "react-router";
import { ROUTES } from "../../../routes";
import { useTranslation } from "react-i18next";
import classNames from "classnames";
import { useRunStore } from "../../../stores/runStore";
import ResetModal from "../../Runner/ResetModal/ResetModal";
import { useShellStore } from "../../../stores/shellStore";
import { useScenarioStore } from "../../../stores/scenarioStore";
import Button from "../../common/buttons/Button/Button";
import styles from "./TopBar.classes";

export interface TopBarProps {
  title: string;
}

const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.closest(
    'input:not([type="checkbox"]), textarea, select, [contenteditable="true"]',
  ) !== null;

const TopBar = ({ title }: TopBarProps) => {
  const { t } = useTranslation();
  const [resetOpen, setResetOpen] = useState(false);
  const [demoPickerOpen, setDemoPickerOpen] = useState(false);
  const busy = useRunStore(state => state.pending !== null);
  const clearPreview = useRunStore(state => state.setPreview);
  const closeReset = () => {
    setResetOpen(false);
    document.getElementById('header-reset-run')?.focus();
  };
  const isRun = useMatch(ROUTES.run) !== null;
  const isEdit = useMatch(ROUTES.edit) !== null;
  const navigate = useNavigate();
  const scenario = useScenarioStore((state) => state.scenario);
  const editDraft = useEditDraftStore(state => state.draft);
  const editScenarioId = useEditDraftStore(state => state.scenarioId);
  const editSaving = useEditDraftStore(state => state.saveState === 'saving');
  const editingScenario = !isRun && editDraft && editScenarioId === scenario?.filename ? editDraft : null;
  const displayScenario = editingScenario ?? scenario;
  const [renaming, setRenaming] = useState(false);
  const renameInput = useRef<HTMLInputElement>(null);
  const originalName = useRef('');
  const finishRename = (cancel = false) => {
    const current = useEditDraftStore.getState().draft?.metadata.name ?? '';
    if (cancel || !current.trim()) useEditDraftStore.getState().setScenarioName(originalName.current);
    setRenaming(false);
    requestAnimationFrame(() => document.getElementById('header-rename-demo')?.focus());
  };
  useEffect(() => { if (renaming) { renameInput.current?.focus(); renameInput.current?.select(); } }, [renaming]);
  useEffect(() => { setRenaming(false); }, [isRun, scenario?.filename]);
  const demoName = displayScenario?.metadata.name || displayScenario?.filename || "Choose a demo";
  const stats = displayScenario ? scenarioStats(displayScenario) : null;
  const demoInitials = demoName.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  const demoColor = [...demoName].reduce((hash, char) => hash + char.charCodeAt(0), 0) % 4;
  const presenterMode = useShellStore((state) => state.presenterMode);
  const enterPresenterMode = useShellStore((state) => state.enterPresenterMode);
  const exitPresenterMode = useShellStore((state) => state.exitPresenterMode);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isRun || isTextField(event.target)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.repeat) return;
      if (event.key.toLowerCase() !== "p" || !scenario) return;

      event.preventDefault();
      if (presenterMode) exitPresenterMode();
      else enterPresenterMode();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isRun, presenterMode, scenario, enterPresenterMode, exitPresenterMode]);

  return (
    <header className={classNames(styles.topbar, "run-header")}>
      <div className="header-demo-identity">
      <h1 className="header-demo-heading">
        {renaming && editingScenario ? <div className="header-demo-renaming" data-demo-color={demoColor}>
          <span className="header-demo-avatar" aria-hidden="true">{demoInitials}</span>
          <span className="header-demo-copy">
            <input ref={renameInput} className="header-demo-title-input" aria-label="Demo name" value={editingScenario.metadata.name ?? ''}
              disabled={editSaving} onChange={event => useEditDraftStore.getState().setScenarioName(event.target.value)}
              onBlur={() => finishRename()}
              onKeyDown={event => {
                if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); }
                if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); finishRename(true); }
              }} />
            <span className="header-demo-meta">{stats ? `${stats.messages} messages · ${stats.channels} ${stats.channels === 1 ? "channel" : "channels"}` : ''}</span>
          </span>
        </div> : (
        <button type="button" id="header-demo-switcher" className="header-demo-switcher" data-demo-color={demoColor}
          disabled={busy} title="Switch demo" aria-label={`Switch demo · ${demoName}`}
          aria-haspopup="dialog" aria-expanded={demoPickerOpen} onClick={() => setDemoPickerOpen(true)}>
          <span className="header-demo-avatar" aria-hidden="true">{demoInitials}</span>
          <span className="header-demo-copy">
            <span className="header-demo-name"><span className="header-demo-name-text">{demoName}</span><Icon name="chevron-down" size="sm" /></span>
            <span className="header-demo-meta">{stats ? `${stats.messages} messages · ${stats.channels} ${stats.channels === 1 ? "channel" : "channels"}` : "Select a demo to get started"}</span>
          </span>
        </button>
        )}
      </h1>
      {editingScenario && !renaming && <IconButton id="header-rename-demo" className="header-demo-rename-toggle" icon="edit" label="Rename demo" size="sm"
        disabled={editSaving || busy} onClick={() => { originalName.current = editingScenario.metadata.name ?? ''; setRenaming(true); }} />}
        <div className="header-page-illustration header-page-illustration-left" aria-hidden="true"><QuickGuideIllustration variant={isRun ? (presenterMode ? "run" : "developer") : "edit"} /></div>
      </div>

      <div className={styles.actions}>
        <div id="header-quick-guide-slot" className="header-quick-guide-slot" />
        <div className="header-mode-switch" role="group" aria-label="Workspace mode">
          <button type="button" aria-pressed={isRun && presenterMode} disabled={!scenario || busy || editSaving}
            onClick={() => { enterPresenterMode(); void navigate(ROUTES.run); }} title="Presenter mode · P">Presenter</button>
          <button type="button" aria-pressed={isRun && !presenterMode} disabled={!scenario || busy || editSaving}
            onClick={() => { exitPresenterMode(); void navigate(ROUTES.run); }} title="Developer mode · P">Developer</button>
          <button type="button" aria-pressed={isEdit} disabled={!scenario || busy || editSaving}
            onClick={() => void navigate(ROUTES.edit)}>Edit</button>
        </div>
        <div className="header-reset-group">
        {isEdit ? <div id="edit-demo-tools-slot" /> :
          <Button id="header-reset-run" className="header-reset-run" variant="outlined" leadingIcon="reset"
            disabled={!scenario || busy} onClick={() => setResetOpen(true)}>{t('runner.reset.button')}</Button>}
        </div>
      </div>
      {demoPickerOpen && <DemoPickerModal open onClose={() => { setDemoPickerOpen(false); document.getElementById("header-demo-switcher")?.focus(); }} />}
      {resetOpen && <ResetModal open onClose={closeReset} onReset={()=>clearPreview(null,null)} />}
    </header>
  );
};

export default TopBar;
