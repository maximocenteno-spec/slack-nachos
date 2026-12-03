import { groupBeats } from '../../utils/run';
import { create } from 'zustand';
import { sameMessage, sameScenario, messageBlock, editableKey, editableIndex, editableMessage, messageCollection } from '../domain/messageDraft';
import type { Scenario, ScenarioMessage } from '@shared/types';

/**
 * The Edit Mode draft store (Ticket 008, Phase E1). This is the single source of
 * truth for *unsaved* scenario edits — a DEEP COPY of the loaded scenario that
 * lives entirely separate from `runStore` (the live Run position) and
 * `scenarioStore` (the last server-confirmed scenario). Editing here never sends
 * to Slack and never moves the Run position.
 *
 * Two invariants keep the later phases honest:
 *
 *  1. **The server owns the truth.** `savedRevision` mirrors the latest committed
 *     draft; `draft` is what the editor mutates. Only a confirmed (mock) save
 *     promotes `draft` → `savedRevision` and returns the state to `clean`.
 *  2. **Secrets are references, not content** (spec §12). The draft carries
 *     scenario content only. Legacy inline `metadata.tokens` (literal secrets)
 *     are STRIPPED on load so no secret ever enters this store, client storage,
 *     logs, or a (mock) Claude prompt. `metadata.tokenEnv` holds env-var *names*,
 *     not values, so it is safe to keep. Credentials are a separate model
 *     (`CredentialSummary`, E3) and never live here.
 *
 * State model (spec §9):
 *   clean → dirty → saving → clean
 *                     └────→ save-failed → (retry) → saving
 *   clean/dirty → conflict → (review) → dirty|clean
 */
export type SaveState = 'clean' | 'dirty' | 'saving' | 'save-failed' | 'conflict';

/** How many past/future entries the undo/redo history retains (bounded). */
const HISTORY_LIMIT = 100;

/**
 * Remove any literal secret from a scenario before it enters the draft. Only the
 * legacy `metadata.tokens` map holds real tokens; `tokenEnv` is env-var names.
 */
function stripSecrets(scenario: Scenario): Scenario {
  const clone: Scenario = structuredClone(scenario);
  if (clone.metadata?.tokens) delete clone.metadata.tokens;
  return clone;
}

/** A stable deep copy for the draft / saved snapshots. */
function snapshot(scenario: Scenario): Scenario {
  return structuredClone(scenario);
}

/** Next available numeric-ish id for a freshly added message (temp local id). */
let tempIdCounter = -1;
const nextTempId = (): number => tempIdCounter--;

interface DraftHistory {
  past: Scenario[];
  future: Scenario[];
}

interface MessageHistory { past: ScenarioMessage[]; future: ScenarioMessage[]; }
interface EditDraftState {
  messageHistory: Record<string, MessageHistory>;
  undoMessage: (id: number | string) => void;
  redoMessage: (id: number | string) => void;
  discardMessage: (id: number | string) => void;
  acceptMessageSave: (id: number | string, saved: Scenario) => void;
  acceptOrderSave: (saved: Scenario) => void;
  /** `filename` of the scenario currently loaded into the draft, or null. */
  scenarioId: string | null;
  /** The editable working copy. Mutations replace this immutably. */
  draft: Scenario | null;
  /** The latest saved revision — what Discard restores to. */
  savedRevision: Scenario | null;
  /** Mock server revision counter, bumped on each successful save. */
  revision: number;
  saveState: SaveState;
  history: DraftHistory;
  /** The row the editor has expanded/selected (E2/E3 consume this). */
  selectedMessageId: number | string | null;
  /**
   * Mutations applied since the draft was last clean, and whether any of them
   * was structural (delete/move/reorder/remove-channel). Drives the "confirm
   * discard when more than one field changed or an item moved" rule (spec §6.6).
   */
  dirtyMutations: number;
  structuralChange: boolean;

  // --- lifecycle ---------------------------------------------------------
  /** Load a scenario into the draft (deep copy, secrets stripped, history cleared). */
  loadScenario: (scenario: Scenario, scenarioId: string) => void;
  /** Drop the draft entirely (e.g. no scenario selected). */
  clear: () => void;
  setSelectedMessage: (id: number | string | null) => void;

  // --- editable mutations (E2 fills real usage; typed + minimal for E1) ---
  patchMessage: (id: number | string, patch: Partial<ScenarioMessage>) => void;
  setDelay: (id: number | string, delaySeconds: number) => void;
  setScenarioName: (name: string) => void;
  /** Append a message to a channel (end of send order). Returns the new temp id. */
  addMessage: (channelKey: string, message?: Partial<ScenarioMessage>) => number;
  /** Insert a fresh message directly after `id` in send order, same channel. Returns its id. */
  addMessageAfter: (id: number | string) => number | null;
  /** Duplicate a message directly after the original and select the copy (E2). */
  duplicateMessage: (id: number | string) => void;
  removeMessage: (id: number | string) => void;
  moveMessage: (id: number | string, toIndex: number) => void;
  reorderMessage: (fromIndex: number, toIndex: number) => void;
  /**
   * Drag-and-drop move: place `id` directly before/after `targetId` in the FLAT
   * send order. Other channels' messages keep their relative positions.
   */
  moveMessageRelative: (
    id: number | string,
    targetId: number | string,
    position: 'before' | 'after',
  ) => void;
  /** Move a message into another channel, repositioning it into that group (E2). */
  moveMessageToChannel: (id: number | string, channelKey: string) => void;
  /** Set how a message enters the run (manual / chained / typed live / history). */
  setSendMode: (id: number | string, patch: Partial<ScenarioMessage>) => void;
  addChannel: (key: string, label?: string) => void;
  createChannelForMessage: (id: number | string, key: string) => void;
  renameChannel: (key: string, label: string) => void;
  /** Rename a channel's display key across metadata AND every message (E2). */
  renameChannelKey: (oldKey: string, newKey: string) => void;
  reorderChannel: (fromIndex: number, toIndex: number) => void;
  /** Drag-and-drop channel move by key. Only reorders `metadata.channels`; send order is untouched. */
  moveChannelRelative: (key: string, targetKey: string, position: 'before' | 'after') => void;
  removeChannel: (key: string) => void;
  /**
   * Replace the whole draft with an uploaded scenario (prototype upload).
   * One undoable, structural change; secrets are stripped as on load.
   */
  replaceDraft: (scenario: Scenario) => void;
  /** Reorder Mode: apply a new global send order (ids in order). One undoable change. */
  setMessageOrder: (ids: Array<number | string>) => void;
  /**
   * Reorder Mode move: place `id` before/after `targetId` in the FLAT send order
   * and (when crossing into another channel group) give it that group's
   * destination. One undoable change.
   */
  relocateMessage: (
    id: number | string,
    targetId: number | string | null,
    position: 'before' | 'after',
    destination?: Pick<ScenarioMessage, 'channel' | 'channelLookup' | 'targetCodeChannel'>,
  ) => void;

  // --- history ------------------------------------------------------------
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  /** Restore the draft to the latest saved revision (Discard). */
  resetToSaved: () => void;

  // --- save lifecycle (the async commit itself is mocked in editService) --
  beginSave: () => void;
  saveSucceeded: () => void;
  saveFailed: () => void;
  conflictDetected: () => void;
  resolveConflict: () => void;
}

/** Distinct channel keys present in a scenario (metadata map first, else messages). */
export function draftChannelKeys(scenario: Scenario | null): string[] {
  if (!scenario) return [];
  const fromMeta = Object.keys(scenario.metadata?.channels ?? {});
  if (fromMeta.length) return fromMeta;
  const seen = new Set<string>();
  for (const message of scenario.messages) {
    const key = message.channel ?? message.channelLookup?.name ?? message.targetCodeChannel;
    if (key) seen.add(key);
  }
  return [...seen];
}

export const useEditDraftStore = create<EditDraftState>((set, get) => {
  /**
   * The heart of the store: apply `mutator` to a cloned draft, push the previous
   * draft onto the undo stack (bounded), clear the redo stack, and enter `dirty`
   * synchronously. Every editable mutation routes through here so the state
   * model can never drift from what the user did.
   */
  const commit = (
    mutator: (draft: Scenario) => void,
    options: { structural?: boolean } = {},
  ): void => {
    const { draft, history, dirtyMutations, structuralChange } = get();
    if (!draft) return;
    const nextDraft = snapshot(draft);
    mutator(nextDraft);
    if (JSON.stringify(nextDraft) === JSON.stringify(draft)) return;
    const messageHistory = { ...get().messageHistory };
    for (const collection of ['messages', 'history'] as const) {
      const nextById = new Map((nextDraft[collection] ?? []).map(message => [message.id, message]));
      for (const previous of draft[collection] ?? []) {
        const next = nextById.get(previous.id);
        if (previous.id == null || !next || sameMessage(previous, next)) continue;
        const key = String(editableKey(collection, previous.id));
        const entries = messageHistory[key] ?? { past: [], future: [] };
        messageHistory[key] = { past: [...entries.past, structuredClone(previous)].slice(-HISTORY_LIMIT), future: [] };
      }
    }
    set({
      messageHistory,
      draft: nextDraft,
      history: {
        past: [...history.past, draft].slice(-HISTORY_LIMIT),
        future: [],
      },
      saveState: sameScenario(nextDraft, get().savedRevision) ? 'clean' : 'dirty',
      dirtyMutations: dirtyMutations + 1,
      structuralChange: structuralChange || !!options.structural,
    });
  };

  const findIndexById = (draft: Scenario, id: number | string): number =>
    draft.messages.findIndex((message) => (message.id ?? '') === id);

  return {
    scenarioId: null,
    draft: null,
    savedRevision: null,
    revision: 0,
    saveState: 'clean',
    history: { past: [], future: [] },
    messageHistory: {},
    selectedMessageId: null,
    dirtyMutations: 0,
    structuralChange: false,

    loadScenario: (scenario, scenarioId) => {
      const clean = stripSecrets(scenario);
      tempIdCounter = Math.min(tempIdCounter, ...[...clean.messages, ...(clean.history ?? [])].map(m => typeof m.id === "number" ? m.id - 1 : -1));
      set({
        scenarioId,
        draft: clean,
        savedRevision: snapshot(clean),
        revision: 0,
        saveState: 'clean',
        history: { past: [], future: [] },
        messageHistory: {},
        selectedMessageId: null,
        dirtyMutations: 0,
        structuralChange: false,
      });
    },

    clear: () =>
      set({
        scenarioId: null,
        draft: null,
        savedRevision: null,
        revision: 0,
        saveState: 'clean',
        history: { past: [], future: [] },
        messageHistory: {},
        selectedMessageId: null,
        dirtyMutations: 0,
        structuralChange: false,
      }),

    setSelectedMessage: (selectedMessageId) => set({ selectedMessageId }),

    patchMessage: (id, patch) =>
      commit((draft) => {
        const collection = messageCollection(id);
        const index = editableIndex(draft, id);
        if (index >= 0) draft[collection]![index] = { ...draft[collection]![index], ...patch };
      }),

    setDelay: (id, delaySeconds) => {
      const clamped = Math.max(0, Math.min(999, Math.round(delaySeconds)));
      commit((draft) => {
        const collection = messageCollection(id);
        const index = editableIndex(draft, id);
        if (index >= 0) draft[collection]![index] = { ...draft[collection]![index], delay: clamped };
      });
    },

    setScenarioName: (name) =>
      commit((draft) => {
        draft.metadata = { ...draft.metadata, name };
      }),

    addMessage: (channelKey, message = {}) => {
      const id = nextTempId();
      commit(
        (draft) => {
          draft.messages.push({ id, channel: channelKey, text: '', ...message });
        },
        { structural: true },
      );
      return id;
    },

    addMessageAfter: (afterId) => {
      const draft = get().draft;
      if (!draft) return null;
      const index = findIndexById(draft, afterId);
      if (index < 0) return null;
      const anchor = draft.messages[index]!;
      const id = nextTempId();
      commit(
        (next) => {
          // Same destination as the anchor so it lands in the same channel group.
          const fresh: ScenarioMessage = { id, text: '', user: anchor.user };
          if (anchor.channel) fresh.channel = anchor.channel;
          else if (anchor.channelLookup) fresh.channelLookup = { ...anchor.channelLookup };
          else if (anchor.targetCodeChannel) fresh.targetCodeChannel = anchor.targetCodeChannel;
          const block = groupBeats(next.messages).find(beat => beat.start === index);
          next.messages.splice(index + (block?.messages.length ?? 1), 0, fresh);
        },
        { structural: true },
      );
      return id;
    },

    duplicateMessage: (id) => {
      const copyId = nextTempId();
      commit(
        (draft) => {
          const index = findIndexById(draft, id);
          if (index < 0) return;
          const block = groupBeats(draft.messages).find(beat => beat.start === index);
          const originals = block?.messages ?? [draft.messages[index]!];
          const copies = originals.map((message, offset) => {
            const { displayed, bypassed, ...authored } = message;
            return { ...authored, id: offset === 0 ? copyId : nextTempId() };
          });
          draft.messages.splice(index + originals.length, 0, ...copies);
        },
        { structural: true },
      );
      set({ selectedMessageId: copyId });
    },

    removeMessage: (id) =>
      commit(
        (draft) => {
          const index = findIndexById(draft, id);
          if (index >= 0) {
            const block = groupBeats(draft.messages).find(beat => beat.start === index);
            draft.messages.splice(index, block?.messages.length ?? 1);
          }
        },
        { structural: true },
      ),

    moveMessage: (id, toIndex) =>
      commit(
        (draft) => {
          const from = findIndexById(draft, id);
          if (from < 0) return;
          const [moved] = draft.messages.splice(from, 1);
          draft.messages.splice(Math.max(0, Math.min(draft.messages.length, toIndex)), 0, moved);
        },
        { structural: true },
      ),

    reorderMessage: (fromIndex, toIndex) =>
      commit(
        (draft) => {
          if (fromIndex < 0 || fromIndex >= draft.messages.length) return;
          const [moved] = draft.messages.splice(fromIndex, 1);
          draft.messages.splice(Math.max(0, Math.min(draft.messages.length, toIndex)), 0, moved);
        },
        { structural: true },
      ),

    moveMessageRelative: (id, targetId, position) =>
      commit(
        (draft) => {
          if (id === targetId) return;
          const from = findIndexById(draft, id);
          if (from < 0) return;
          const [moved] = draft.messages.splice(from, 1);
          const target = findIndexById(draft, targetId);
          if (target < 0 || !moved) {
            if (moved) draft.messages.splice(from, 0, moved);
            return;
          }
          draft.messages.splice(position === 'before' ? target : target + 1, 0, moved);
        },
        { structural: true },
      ),

    moveMessageToChannel: (id, channelKey) =>
      commit(
        (draft) => {
          const from = findIndexById(draft, id);
          if (from < 0) return;
          const [moved] = draft.messages.splice(from, 1);
          if (!moved) return;
          // Resolve strictly by the channel key from now on.
          moved.channel = channelKey;
          delete moved.channelLookup;
          delete moved.targetCodeChannel;
          // Drop it after the last message already in that channel, else at the end.
          let insertAt = draft.messages.length;
          for (let i = draft.messages.length - 1; i >= 0; i--) {
            if (draft.messages[i]!.channel === channelKey) {
              insertAt = i + 1;
              break;
            }
          }
          draft.messages.splice(insertAt, 0, moved);
        },
        { structural: true },
      ),

    setSendMode: (id, patch) =>
      commit(
        (draft) => {
          const index = findIndexById(draft, id);
          if (index < 0) return;
          const next: ScenarioMessage = { ...draft.messages[index]!, ...patch };
          // Drop cleared flags entirely rather than writing `false` into the JSON.
          for (const key of ['isHistory', 'skip', 'sendAutomatically'] as const) {
            if (!next[key]) delete next[key];
          }
          draft.messages[index] = next;
        },
        { structural: true },
      ),

    addChannel: (key, label) =>
      commit(
        (draft) => {
          draft.metadata = {
            ...draft.metadata,
            channels: { ...(draft.metadata.channels ?? {}), [key]: label ?? key },
          };
        },
        { structural: true },
      ),

    createChannelForMessage: (id, key) => {
      const current = get().draft;
      if (!current || editableIndex(current, id) < 0 || draftChannelKeys(current).includes(key)) return;
      const collection = messageCollection(id);
      commit(draft => {
        draft.metadata = { ...draft.metadata, channels: { ...draft.metadata.channels, [key]: `LOCAL-${key}` } };
        const index = editableIndex(draft, id);
        const message = { ...draft[collection]![index], channel: key };
        delete message.channelLookup;
        delete message.targetCodeChannel;
        draft[collection]![index] = message;
      }, { structural: true });
      set({ selectedMessageId: id });
    },

    renameChannel: (key, label) =>
      commit((draft) => {
        if (!draft.metadata.channels) return;
        draft.metadata = {
          ...draft.metadata,
          channels: { ...draft.metadata.channels, [key]: label },
        };
      }),

    renameChannelKey: (oldKey, newKey) => {
      const clean = newKey.trim();
      if (!clean || clean === oldKey) return;
      commit(
        (draft) => {
          // Rebuild the channels map, preserving order but re-keying oldKey → newKey.
          if (draft.metadata.channels) {
            const rebuilt: Record<string, string> = {};
            for (const [key, value] of Object.entries(draft.metadata.channels)) {
              rebuilt[key === oldKey ? clean : key] = value;
            }
            draft.metadata = { ...draft.metadata, channels: rebuilt };
          }
          // Re-point every message that referenced the old channel name.
          draft.messages = draft.messages.map((message) => {
            if (message.channel === oldKey) return { ...message, channel: clean };
            if (message.channelLookup?.name === oldKey) {
              return { ...message, channelLookup: { ...message.channelLookup, name: clean } };
            }
            return message;
          });
        },
        { structural: true },
      );
    },

    reorderChannel: (fromIndex, toIndex) =>
      commit(
        (draft) => {
          const entries = Object.entries(draft.metadata.channels ?? {});
          if (fromIndex < 0 || fromIndex >= entries.length) return;
          const [moved] = entries.splice(fromIndex, 1);
          entries.splice(Math.max(0, Math.min(entries.length, toIndex)), 0, moved);
          draft.metadata = { ...draft.metadata, channels: Object.fromEntries(entries) };
        },
        { structural: true },
      ),

    moveChannelRelative: (key, targetKey, position) =>
      commit(
        (draft) => {
          if (key === targetKey) return;
          const entries = Object.entries(draft.metadata.channels ?? {});
          const from = entries.findIndex(([k]) => k === key);
          if (from < 0) return;
          const [moved] = entries.splice(from, 1);
          const target = entries.findIndex(([k]) => k === targetKey);
          if (target < 0 || !moved) return;
          entries.splice(position === 'before' ? target : target + 1, 0, moved);
          draft.metadata = { ...draft.metadata, channels: Object.fromEntries(entries) };
        },
        { structural: true },
      ),

    relocateMessage: (id, targetId, position, destination) =>
      commit(
        (draft) => {
          if (id === targetId) return;
          const from = findIndexById(draft, id);
          if (from < 0) return;
          const [moved] = draft.messages.splice(from, 1);
          if (!moved) return;
          if (destination) {
            delete moved.channel;
            delete moved.channelLookup;
            delete moved.targetCodeChannel;
            Object.assign(moved, structuredClone(destination));
          }
          // No target (moving into an EMPTY group): keep the send position.
          const target = targetId == null ? -1 : findIndexById(draft, targetId);
          if (target < 0) {
            draft.messages.splice(from, 0, moved);
            return;
          }
          draft.messages.splice(position === 'before' ? target : target + 1, 0, moved);
        },
        { structural: true },
      ),

    setMessageOrder: (ids) =>
      commit(
        (draft) => {
          const blocks = groupBeats(draft.messages);
          const byId = new Map(blocks.map(block => [block.messages[0]?.id ?? '', block]));
          const ordered = ids.map(id => byId.get(id)).filter((block): block is typeof blocks[number] => !!block);
          const listed = new Set(ordered.map(block => block.messages[0]?.id));
          for (const block of blocks) if (!listed.has(block.messages[0]?.id)) ordered.push(block);
          draft.messages = ordered.flatMap(block => block.messages);
        },
        { structural: true },
      ),

    replaceDraft: (scenario) => {
      const clean = stripSecrets(scenario);
      tempIdCounter = Math.min(tempIdCounter, ...[...clean.messages, ...(clean.history ?? [])].map(m => typeof m.id === "number" ? m.id - 1 : -1));
      commit(
        (draft) => {
          draft.metadata = clean.metadata;
          draft.messages = clean.messages;
          draft.history = clean.history;
        },
        { structural: true },
      );
      set({ selectedMessageId: null });
    },

    removeChannel: (key) =>
      commit(
        (draft) => {
          if (!draft.metadata.channels) return;
          const channels = { ...draft.metadata.channels };
          delete channels[key];
          draft.metadata = { ...draft.metadata, channels };
        },
        { structural: true },
      ),

    undoMessage: (id) => {
      const state = get();
      const entries = state.messageHistory[String(id)];
      const collection = messageCollection(id);
      const current = editableMessage(state.draft, id);
      if (!state.draft || !current || !entries?.past.length) return;
      const draft = snapshot(state.draft);
      draft[collection] = (draft[collection] ?? []).map(m => editableKey(collection, m.id!) === id ? structuredClone(entries.past[entries.past.length - 1]!) : m);
      set({ draft, saveState: sameScenario(draft, state.savedRevision) ? 'clean' : 'dirty',
        messageHistory: { ...state.messageHistory, [String(id)]: { past: entries.past.slice(0, -1), future: [structuredClone(current), ...entries.future] } } });
    },
    redoMessage: (id) => {
      const state = get();
      const entries = state.messageHistory[String(id)];
      const collection = messageCollection(id);
      const current = editableMessage(state.draft, id);
      if (!state.draft || !current || !entries?.future.length) return;
      const draft = snapshot(state.draft);
      draft[collection] = (draft[collection] ?? []).map(m => editableKey(collection, m.id!) === id ? structuredClone(entries.future[0]!) : m);
      set({ draft, saveState: sameScenario(draft, state.savedRevision) ? 'clean' : 'dirty',
        messageHistory: { ...state.messageHistory, [String(id)]: { past: [...entries.past, structuredClone(current)], future: entries.future.slice(1) } } });
    },
    discardMessage: (id) => {
      const state = get();
      if (!state.draft) return;
      const saved = messageBlock(state.savedRevision, id);
      const current = messageBlock(state.draft, id);
      const draft = snapshot(state.draft);
      const collection = messageCollection(id);
      const at = editableIndex(draft, id);
      if (at >= 0) draft[collection]!.splice(at, current.length, ...structuredClone(saved));
      const messageHistory = { ...state.messageHistory };
      for (const message of [...current, ...saved]) delete messageHistory[String(editableKey(collection, message.id!))];
      set({ draft, messageHistory, history: { past: [], future: [] }, saveState: sameScenario(draft, state.savedRevision) ? 'clean' : 'dirty' });
    },
    acceptOrderSave: (saved) => {
      const state = get();
      if (!state.draft) return;
      set({ savedRevision: snapshot(saved), history: { past: [], future: [] }, revision: state.revision + 1,
        saveState: sameScenario(state.draft, saved) ? 'clean' : 'dirty' });
    },
    acceptMessageSave: (id, saved) => {
      const state = get();
      if (!state.draft) return;
      const draft = snapshot(state.draft);
      const current = messageBlock(state.draft, id);
      const messages = messageBlock(saved, id);
      const collection = messageCollection(id);
      const at = editableIndex(draft, id);
      if (at >= 0 && messages.length) draft[collection]!.splice(at, current.length, ...structuredClone(messages));
      const messageHistory = { ...state.messageHistory };
      for (const message of [...current, ...messages]) delete messageHistory[String(editableKey(collection, message.id!))];
      set({ draft, savedRevision: snapshot(saved), messageHistory, history: { past: [], future: [] }, revision: state.revision + 1,
        saveState: sameScenario(draft, saved) ? 'clean' : 'dirty' });
    },

    undo: () => {
      const { history, draft } = get();
      if (!draft || history.past.length === 0) return;
      const previous = history.past[history.past.length - 1]!;
      set({
        draft: previous,
        history: {
          past: history.past.slice(0, -1),
          future: [draft, ...history.future].slice(0, HISTORY_LIMIT),
        },
        saveState: 'dirty',
      });
    },

    redo: () => {
      const { history, draft } = get();
      if (!draft || history.future.length === 0) return;
      const next = history.future[0]!;
      set({
        draft: next,
        history: {
          past: [...history.past, draft].slice(-HISTORY_LIMIT),
          future: history.future.slice(1),
        },
        saveState: 'dirty',
      });
    },

    canUndo: () => get().history.past.length > 0,
    canRedo: () => get().history.future.length > 0,

    resetToSaved: () => {
      const { savedRevision } = get();
      if (!savedRevision) return;
      set({
        draft: snapshot(savedRevision),
        history: { past: [], future: [] },
        messageHistory: {},
        saveState: 'clean',
        dirtyMutations: 0,
        structuralChange: false,
      });
    },

    beginSave: () => set({ saveState: 'saving' }),

    saveSucceeded: () => {
      const { draft, revision } = get();
      if (!draft) return;
      set({
        savedRevision: snapshot(draft),
        revision: revision + 1,
        messageHistory: {},
        saveState: 'clean',
        dirtyMutations: 0,
        structuralChange: false,
      });
    },

    saveFailed: () => set({ saveState: 'save-failed' }),

    conflictDetected: () => set({ saveState: 'conflict' }),

    // Review resolved: fall back to dirty if there are still local edits, else clean.
    resolveConflict: () =>
      set((state) => ({ saveState: state.dirtyMutations > 0 ? 'dirty' : 'clean' })),
  };
});

/** Whether the draft has edits that a save would commit (drives the Save button). */
export const draftIsDirty = (state: SaveState): boolean =>
  state === 'dirty' || state === 'save-failed';
