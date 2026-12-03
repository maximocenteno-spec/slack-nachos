import type { PanelState } from '@shared/types';
import { apiClient } from './apiClient';

export const getPanelState = async (): Promise<PanelState> => {
  const { data } = await apiClient.get<PanelState>('/state');
  return data;
};
