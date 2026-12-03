import { create } from 'zustand';
import type { SentLogEntry } from '@shared/types';
import { getSentLog } from '../api/undoApi';
import type en from '../i18n/locales/en.json';

export type LogTone = 'info' | 'success' | 'warning' | 'error';

type LeafKeys<T, Prefix extends string> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}.${K}`
    : LeafKeys<T[K], `${Prefix}.${K}`>;
}[keyof T & string];

export type LogKey = LeafKeys<(typeof en)['log'], 'log'>;

export interface LogEntry {
  id: number;
  time: string;
  key: LogKey;
  values?: Record<string, string | number>;
  tone: LogTone;
  /** Step id of a sent message, used to skip it when the session history is loaded. */
  sentId?: number;
}

const MAX_ENTRIES = 500;

let nextId = 0;

// StrictMode runs the mount effect twice; the history must only be added once.
let historyRequested = false;

const formatTime = (date: Date) =>
  date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

const entry = (
  key: LogKey,
  values?: LogEntry['values'],
  tone: LogTone = 'info',
  date = new Date(),
  sentId?: number,
): LogEntry => ({ id: nextId++, time: formatTime(date), key, values, tone, sentId });

// Slack `ts` is the send time in seconds, so the line keeps its original time.
const sentEntry = (sent: SentLogEntry): LogEntry => {
  const date = sent.ts ? new Date(Number(sent.ts) * 1000) : new Date();
  return sent.user
    ? entry('log.sent', { id: sent.id ?? '', user: sent.user }, 'success', date, sent.id)
    : entry('log.sentNoUser', { id: sent.id ?? '' }, 'success', date, sent.id);
};

interface LogState {
  entries: LogEntry[];
  append: (key: LogKey, values?: LogEntry['values'], tone?: LogTone, sentId?: number) => void;
  loadSentHistory: () => Promise<void>;
}

export const useLogStore = create<LogState>((set) => ({
  entries: [entry('log.initialized')],
  append: (key, values, tone, sentId) =>
    set((state) => ({
      entries: [...state.entries, entry(key, values, tone, new Date(), sentId)].slice(-MAX_ENTRIES),
    })),
  loadSentHistory: async () => {
    if (historyRequested) return;
    historyRequested = true;
    try {
      const sent = await getSentLog();
      set((state) => {
        // A send that finished while the request was in flight is already logged.
        const logged = new Set(state.entries.map((line) => line.sentId).filter((id) => id != null));
        const missing = sent.filter((item) => item.id == null || !logged.has(item.id));
        if (missing.length === 0) return state;
        return { entries: [...missing.map(sentEntry), ...state.entries].slice(-MAX_ENTRIES) };
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      useLogStore.getState().append('log.sessionLogError', { message }, 'error');
    }
  },
}));

export const writeToLog = (
  key: LogKey,
  values?: LogEntry['values'],
  tone?: LogTone,
  sentId?: number,
) => useLogStore.getState().append(key, values, tone, sentId);
