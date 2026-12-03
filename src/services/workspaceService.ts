import { cleanDemoContent, fullWipe, setupHistory } from '../api/cleanupApi';
import { writeToLog } from '../stores/logStore';
import { useScenarioStore } from '../stores/scenarioStore';

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** Best-effort panel refresh after a successful action — never fails the action. */
const refreshAfterAction = async (): Promise<void> => {
  try {
    await useScenarioStore.getState().refresh();
  } catch (error) {
    writeToLog('log.stateRefreshFailed', { message: messageOf(error) }, 'warning');
  }
};

/**
 * Setup / cleanup actions for the Slack workspace tab. Each call hits the real
 * Nest API, then best-effort refreshes panel state. API success is reported
 * independently of any subsequent refresh failure.
 */
export const workspaceService = {
  async setupHistory(): Promise<{ count: number }> {
    writeToLog('log.setupStarting');
    try {
      const result = await setupHistory();
      if (!result.success) throw new Error('Setup history failed');
      writeToLog('log.setupDone', { count: result.count }, 'success');
      await refreshAfterAction();
      return { count: result.count };
    } catch (error) {
      writeToLog('log.setupFailed', { message: messageOf(error) }, 'error');
      throw error;
    }
  },

  async cleanDemoContent(): Promise<{ deleted: number }> {
    writeToLog('log.cleanStarting');
    try {
      const result = await cleanDemoContent();
      if (!result.success) throw new Error(result.error || 'Clean demo failed');
      const deleted = result.deleted ?? 0;
      writeToLog('log.cleanDone', { deleted }, 'success');
      if (result.errors?.length) {
        writeToLog('log.cleanWarnings', { message: result.errors.join('; ') }, 'warning');
      }
      await refreshAfterAction();
      return { deleted };
    } catch (error) {
      writeToLog('log.cleanFailed', { message: messageOf(error) }, 'error');
      throw error;
    }
  },

  async fullWipe(): Promise<{ mode?: string }> {
    writeToLog('log.wipeStarting');
    try {
      const result = await fullWipe();
      if (!result.success) throw new Error(result.error || 'Full wipe failed');
      writeToLog('log.wipeDone', { mode: result.mode ?? 'unknown' }, 'success');
      await refreshAfterAction();
      return { mode: result.mode };
    } catch (error) {
      writeToLog('log.wipeFailed', { message: messageOf(error) }, 'error');
      throw error;
    }
  },
};
