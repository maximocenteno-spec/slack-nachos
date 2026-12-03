import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import WorkspaceQuickGuide from '../components/common/WorkspaceQuickGuide';
import HeaderQuickGuide from '../components/common/HeaderQuickGuide';
import { useScenarioStore } from '../stores/scenarioStore';
import { savePrototype, resetPrototype } from '../prototype/localApi';
import { saveJsonFile } from '../utils/download';
import { useEditDraftStore, draftIsDirty } from './stores/editDraftStore';
import { useShellStore } from './stores/shellStore';
import { validateTimeline } from './services/editService';
import { EditTimeline } from './components/edit/timeline/EditTimeline';
import EditRightPanel from './components/edit/inspector/EditRightPanel';
import { MessageSaveContext, OrderSaveContext } from './components/edit/MessageEditActions';
import { mergeMessageSave, mergeOrderSave, messageCollection, editableMessage } from './domain/messageDraft';
import EditQuickGuide from './components/edit/EditQuickGuide';
import { ConfirmDialog } from './components/edit/ConfirmDialog';
import { Button, Icon } from './components/ui';
import { OverflowMenu } from './components/edit/timeline/OverflowMenu';
import './editor.css';

type Validation = ReturnType<typeof validateTimeline>;
export default function MessageEditor() {
  const scenario = useScenarioStore(s => s.scenario);
  const draft = useEditDraftStore(s => s.draft);
  const scenarioId = useEditDraftStore(s => s.scenarioId);
  const saveState = useEditDraftStore(s => s.saveState);
  const announcement = useShellStore(s => s.announcement);
  const [validation, setValidation] = useState<Validation | null>(null);
  const [notice, setNotice] = useState('');
  const [saveToast, setSaveToast] = useState(0);
  const toastSequence = useRef(0);
  const [toastClosing, setToastClosing] = useState(false);
  useEffect(() => {
    if (!saveToast) return;
    setToastClosing(false);
    const fadeTimer = setTimeout(() => setToastClosing(true), 3820);
    const timer = setTimeout(() => setSaveToast(0), 4000);
    return () => { clearTimeout(fadeTimer); clearTimeout(timer); };
  }, [saveToast]);
  useEffect(() => { setSaveToast(0); }, [scenarioId]);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [raw, setRaw] = useState('');
  const importInput = useRef<HTMLInputElement>(null);
  const [toolsHost, setToolsHost] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => { setToolsHost(document.getElementById("edit-demo-tools-slot")); }, []);
  const [guideOpen, setGuideOpen] = useState(() => {
    try { return localStorage.getItem('slack-control-panel-v2.edit-guide-dismissed') !== 'true'; } catch { return true; }
  });
  const openGuide = () => {
    setGuideOpen(true);
    try { localStorage.removeItem('slack-control-panel-v2.edit-guide-dismissed'); } catch { /* In-session preference still works. */ }
    requestAnimationFrame(() => document.getElementById('edit-quick-guide')?.scrollIntoView({ block: 'start', behavior: 'auto' }));
  };
  const dismissGuide = () => {
    setGuideOpen(false);
    try { localStorage.setItem('slack-control-panel-v2.edit-guide-dismissed', 'true'); } catch { /* In-session preference still works. */ }
    requestAnimationFrame(() => document.getElementById('edit-quick-guide-toggle')?.focus({ preventScroll: true }));
  };
  const dirty = draftIsDirty(saveState);
  useEffect(() => {
    if (scenario && (!draft || scenario.filename !== scenarioId)) {
      useEditDraftStore.getState().loadScenario(scenario, scenario.filename ?? 'prototype');
      setValidation(null);
    }
  }, [scenario, scenarioId, draft]);
  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      if (dirty) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, [dirty]);
  const save = async (messageId?: number | string, scope: 'message' | 'order' = 'message'): Promise<boolean> => {
    const store = useEditDraftStore.getState();
    if (!store.draft || store.saveState === 'saving' || !draftIsDirty(store.saveState)) return false;
    const live = useScenarioStore.getState().scenario;
    if (!live) return false;
    const candidate = scope === 'order' ? mergeOrderSave(live, store.draft) : messageId === undefined ? structuredClone(store.draft) : mergeMessageSave(live, store.draft, messageId);
    const result = validateTimeline(candidate);
    setValidation(result);
    if (!result.ok) return false;
    setSaveToast(0);
    store.beginSave();
    try {
      const next = candidate;
      // Playback flags belong to the current run, not the editor's older snapshot.
      next.messages = next.messages.map((m: any) => {
        const current = live?.messages.find((item: any) => item.id === m.id);
        return { ...m, displayed: current?.displayed ?? false, bypassed: current?.bypassed ?? false };
      });
      next.history = (next.history ?? []).map((m: any) => {
        const current = live?.history?.find((item: any) => item.id === m.id);
        return { ...m, displayed: current?.displayed ?? false };
      });
      savePrototype(next);
      await useScenarioStore.getState().refresh();
      if (scope === 'order') useEditDraftStore.getState().acceptOrderSave(next);
      else if (messageId === undefined) useEditDraftStore.getState().loadScenario(next, next.filename ?? 'prototype');
      else useEditDraftStore.getState().acceptMessageSave(messageId, next);
      setNotice('');
      setToastClosing(false);
      setSaveToast(++toastSequence.current);
      return true;
    } catch (error) {
      store.saveFailed();
      setNotice(error instanceof Error ? error.message : String(error));
      return false;
    }
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || document.querySelector('[role="dialog"]:not(.message-edit-popover-frame), dialog[open]')) return;
      const key = event.key.toLowerCase();
      const row = (event.target as HTMLElement)?.closest<HTMLElement>('.sdc-edit-row');
      const id = row?.dataset.id && messageCollection(row.dataset.id) === 'history' ? row.dataset.id : useEditDraftStore.getState().draft?.messages.find(m => String(m.id) === row?.dataset.id)?.id;
      if (key === 's') { event.preventDefault(); if (id != null) void save(id); return; }
      if ((event.target as HTMLElement)?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (key === 'z') {
        event.preventDefault();
        const store = useEditDraftStore.getState();
        if (store.saveState !== 'saving' && id != null) event.shiftKey ? store.redoMessage(id) : store.undoMessage(id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const importDraft = (value: any) => {
    if (!value?.metadata || !Array.isArray(value.messages)) throw new Error('Use a scenario with metadata and messages.');
    useEditDraftStore.getState().replaceDraft({ ...draft, ...value });
    setValidation(null);
    setNotice('Imported into your draft. Review and save each message, then use Reorder to save its position.');
  };
  if (!draft) return null;
  const currentValidation = validation;
  return (
    <section className="reference-message-editor" aria-label="Demo message editor">
      <>
        {toolsHost && createPortal(<div className="reference-message-editor header-demo-tools">
        <OverflowMenu label="Demo tools" buttonLabel="Demo tools" items={[
          { label: 'Import JSON', icon: 'upload', onSelect: () => importInput.current?.click() },
          { label: 'Export JSON', icon: 'download', onSelect: () => {
            try { saveJsonFile(draft.filename ?? 'prototype.json', draft); } catch (error) { setNotice(String(error)); }
          } },
          { label: 'Advanced JSON', icon: 'code', onSelect: () => { setRaw(JSON.stringify(draft, null, 2)); setJsonOpen(true); } },
        ]} />
        </div>, toolsHost)}
        <input ref={importInput} type="file" accept=".json,application/json" aria-label="Import scenario JSON" hidden onChange={async event => {
          const file = event.target.files?.[0];
          try { if (file) importDraft(JSON.parse(await file.text())); } catch (error) { setNotice(String(error)); }
          event.target.value = '';
        }} />
      </>
      {currentValidation && !currentValidation.ok && <div role="alert" className="merged-edit-errors">{currentValidation.message} {currentValidation.errors.map((error, index) => <p key={index}>{messageCollection(error.messageId) === 'history' ? 'Preloaded message' : 'Message'}{editableMessage(draft, error.messageId)?.user ? ` from ${editableMessage(draft, error.messageId)?.user}` : ''}: {error.message}</p>)}</div>}
      {(notice || announcement) && <p className="merged-editor-feedback" role="status">{notice || announcement}</p>}
      {guideOpen && <WorkspaceQuickGuide><div className="reference-message-editor"><EditQuickGuide onDismiss={dismissGuide} /></div></WorkspaceQuickGuide>}
      <div className="merged-editor-grid">
        <div className="merged-editor-timeline"><OrderSaveContext.Provider value={() => save(undefined, 'order')}><MessageSaveContext.Provider value={id => save(id)}><EditTimeline errorsByMessage={currentValidation?.byMessage} quickGuide={<HeaderQuickGuide inline id="edit-quick-guide-toggle" guideId="edit-quick-guide" open={guideOpen} onOpen={openGuide} onClose={dismissGuide} />} /></MessageSaveContext.Provider></OrderSaveContext.Provider></div>
        <EditRightPanel />
      </div>
        <div className="edit-save-toast-region" role="status" aria-live="polite" aria-atomic="true">
          {!!saveToast && <div className="edit-save-toast" key={saveToast} data-closing={toastClosing || undefined}>
            <Icon name="check" size="sm" /><span>Changes saved</span>
            <button type="button" aria-label="Dismiss saved notification" onClick={() => setSaveToast(0)}>×</button>
          </div>}
        </div>
      <details className="merged-restore"><summary>Restore reference demo</summary><p>Replace this browser’s saved demo with the original sample.</p><Button variant="outline" size="sm" onClick={() => setRestoreOpen(true)}>Restore original</Button></details>
      <ConfirmDialog open={restoreOpen} title="Restore reference demo?" body="Replace your saved content and unsaved edits with the original sample." confirmLabel="Restore original" onCancel={() => setRestoreOpen(false)} onConfirm={async () => {
        try {
          resetPrototype();
          await useScenarioStore.getState().refresh();
          const restored = useScenarioStore.getState().scenario;
          if (restored) useEditDraftStore.getState().loadScenario(restored, restored.filename ?? 'prototype');
          setRestoreOpen(false); setValidation(null); setNotice('Reference demo restored.');
        } catch (error) { setNotice(String(error)); }
      }} />

      {jsonOpen && <div className="merged-json-backdrop" role="dialog" aria-modal="true" aria-labelledby="merged-json-title">
        <div className="merged-json-dialog"><h2 id="merged-json-title">Advanced scenario JSON</h2><p>Edit rich message structures, history, and other scenario details.</p>
          <textarea aria-label="Scenario JSON" value={raw} onChange={e => setRaw(e.target.value)} />
          <div><Button variant="outline" onClick={() => setJsonOpen(false)}>Cancel</Button><Button onClick={() => { try { importDraft(JSON.parse(raw)); setJsonOpen(false); } catch (error) { setNotice(String(error)); } }}>Apply to draft</Button></div>
          <p role="status">{notice}</p>
        </div>
      </div>}
    </section>
  );
}
