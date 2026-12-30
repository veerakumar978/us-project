import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../shared/api/client';

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // One retry for connection problems only. Repeating a refused request does not help.
        retry: (count, error) => count < 1 && error instanceof ApiError && error.kind === 'network',
        staleTime: 30_000,
      },
      mutations: { retry: false },
    },
  });
