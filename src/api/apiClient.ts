import { localRequest } from '../prototype/localApi';
export class ApiError extends Error {
  constructor(message: string, readonly status?: number, readonly payload?: unknown) {
    super(message); this.name = 'ApiError';
  }
}
// Prototype-only transport. All operations run in this browser.
export const apiClient = {
  get: async <T,>(path: string): Promise<{data:T}> => ({data: await localRequest(path) as T}),
  post: async <T,>(path: string, body?: any): Promise<{data:T}> => ({data: await localRequest(path, body ?? {}) as T}),
};
