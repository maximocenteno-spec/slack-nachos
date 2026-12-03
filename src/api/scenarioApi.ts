import type { LoadConfigResponse, Scenario } from '@shared/types';
import { apiClient } from './apiClient';

export const loadConfig = async (filename: string): Promise<LoadConfigResponse> => {
  const { data } = await apiClient.post<LoadConfigResponse>('/load-config', { filename });
  return data;
};

export const downloadConfig = async (): Promise<Scenario> => {
  const { data } = await apiClient.get<Scenario>('/download-config');
  return data;
};
