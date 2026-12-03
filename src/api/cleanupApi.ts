import type {
  CleanDemoContentResponse,
  ResetResponse,
  SetupResponse,
} from '@shared/types';
import { apiClient } from './apiClient';

export const setupHistory = async (): Promise<SetupResponse> => {
  const { data } = await apiClient.post<SetupResponse>('/setup');
  return data;
};

export const cleanDemoContent = async (): Promise<CleanDemoContentResponse> => {
  const { data } = await apiClient.post<CleanDemoContentResponse>('/clean-demo-content');
  return data;
};

export const fullWipe = async (): Promise<ResetResponse> => {
  const { data } = await apiClient.post<ResetResponse>('/reset', { confirmed: true });
  return data;
};
