import type {
  AwaitStatusResponse,
  NextResponse,
  SendMessageResponse,
  StartFromResponse,
} from '@shared/types';
import { apiClient } from './apiClient';

export const sendNext = async (defaultDelay: number): Promise<NextResponse> => {
  const { data } = await apiClient.post<NextResponse>('/next', { defaultDelay });
  return data;
};

export const getAwaitStatus = async (): Promise<AwaitStatusResponse> => {
  const { data } = await apiClient.get<AwaitStatusResponse>('/await-status');
  return data;
};

export const sendMessageNow = async (id: number): Promise<SendMessageResponse> => {
  const { data } = await apiClient.post<SendMessageResponse>('/send-message', { id });
  return data;
};

export const startFrom = async (body: {
  stepId: number;
  clearMessages?: boolean;
  send?: boolean;
  defaultDelay?: number;
}): Promise<StartFromResponse> => {
  const { data } = await apiClient.post<StartFromResponse>('/start-from', body);
  return data;
};
