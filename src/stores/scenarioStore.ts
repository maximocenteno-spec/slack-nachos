import { create } from 'zustand';
import type { PanelState, Scenario } from '@shared/types';
import { loadConfig } from '../api/scenarioApi';
import { getPanelState } from '../api/stateApi';
import { runService } from '../services/runService';
import { writeToLog } from './logStore';

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export class PanelRefreshError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PanelRefreshError';
  }
}

interface ScenarioState {
  scenario: Scenario | null;
  /** Scenario filenames available on the server, in picker order. */
  files: string[];
  fileNames: Record<string, string>;
  /** Messages this session sent that Undo can still take back. */
  sentLogCount: number;
  mentionNames: Record<string, string>;
  personaTypes: Record<string, string>;
  status: LoadStatus;
  error: string | null;
  load: () => Promise<void>;
  /** Re-read server state after a run action, without switching to the loading status. */
  refresh: () => Promise<void>;
  applyState: (state: PanelState) => void;
  /**
   * Activate another scenario, then re-read server state. Rejects unless that read was applied.
   * A failed read keeps the activation so a retry does not POST `load-config` again.
   */
  switchScenario: (filename: string) => Promise<void>;
}

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const useScenarioStore = create<ScenarioState>((set, get) => {
  /** `load-config` succeeded for this file, but its panel state is not applied yet. */
  let activatedFilename: string | null = null;
  /** Bumps on every read so an older response cannot overwrite a newer one. */
  let readGeneration = 0;

  const applyPanelState = (state: PanelState) => {
    set({
      scenario: state.currentConfig,
      files: state.files,
      fileNames: state.fileNames,
      sentLogCount: state.sentLogCount,
      mentionNames: state.mentionNames,
      personaTypes: state.personaTypes,
      status: 'ready',
      error: null,
    });
  };

  const fetchPanel = async (): Promise<boolean> => {
    const generation = ++readGeneration;
    try {
      const state = await getPanelState();
      if (generation !== readGeneration) return false;
      applyPanelState(state);
      return true;
    } catch (error) {
      if (generation !== readGeneration) return false;
      throw new PanelRefreshError(errorMessage(error));
    }
  };

  return {
    scenario: null,
    files: [],
    fileNames: {},
    sentLogCount: 0,
    mentionNames: {},
    personaTypes: {},
    status: 'idle',
    error: null,

    load: async () => {
      if (get().status === 'loading') return;
      set({ status: 'loading', error: null });
      try {
        await fetchPanel();
      } catch (error) {
        set({ status: 'error', error: errorMessage(error) });
        writeToLog('log.panelStateError', { message: errorMessage(error) }, 'error');
      }
    },

    refresh: async () => {
      await fetchPanel();
    },

    applyState: (state) => {
      readGeneration += 1;
      applyPanelState(state);
    },

    switchScenario: async (filename) => {
      const epoch = runService.beginScenarioSwitch();
      if (epoch === null) {
        throw new Error('Wait for the current send or undo to finish before switching demos.');
      }

      let applied = false;
      let personas: string[] = [];
      writeToLog('log.loadingConfig', { filename });
      try {
        if (activatedFilename !== filename) {
          try {
            personas = (await loadConfig(filename)).personas ?? [];
          } catch (error) {
            writeToLog('log.configError', { message: errorMessage(error) }, 'error');
            throw error;
          }
          activatedFilename = filename;
        }

        set({ status: 'loading', error: null });
        try {
          const appliedRead = await fetchPanel();
          if (!appliedRead || runService.currentEpoch() !== epoch) {
            throw new PanelRefreshError('The panel refresh did not finish.');
          }
          activatedFilename = null;
          applied = true;
        } catch (error) {
          // A newer read or a newer switch may already own the published state.
          if (get().status !== 'ready' && runService.currentEpoch() === epoch) {
            set({ status: 'error', error: errorMessage(error) });
          }
          writeToLog(
            'log.configRefreshError',
            { name: filename, message: errorMessage(error) },
            'error',
          );
          throw error instanceof PanelRefreshError
            ? error
            : new PanelRefreshError(errorMessage(error));
        }

        const scenario = get().scenario;
        const values = {
          name: scenario?.metadata.name || filename,
          count: scenario?.messages.length ?? 0,
        };
        if (personas.length) {
          writeToLog(
            'log.configLoadedPersonas',
            { ...values, personas: personas.join(', ') },
            'success',
          );
        } else {
          writeToLog('log.configLoaded', values, 'success');
        }
      } finally {
        runService.finishScenarioSwitch(epoch, applied);
      }
    },
  };
});
