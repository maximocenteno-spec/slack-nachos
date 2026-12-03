import type { SentLogEntry, UndoResponse } from '@shared/types';
import { apiClient } from './apiClient';

export const undoLast = async (): Promise<UndoResponse> => {
  const { data } = await apiClient.post<UndoResponse>('/undo');
  return data;
};

export const getSentLog = async (): Promise<SentLogEntry[]> => {
  const { data } = await apiClient.get<{ entries: SentLogEntry[] }>('/sent-log');
  return data.entries;
};
