import { apiRequest } from './client';

export interface Health {
  status: 'UP' | 'DEGRADED';
  database: 'UP' | 'DOWN';
}

/** 503 is a normal answer here: the API works but its database does not. */
export const getHealth = (signal?: AbortSignal) =>
  apiRequest<Health>('/health', { signal, accept: [503] });
