import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { noticeEndedSession } from '../modules/identity/session/session';
import { ApiError } from '../shared/api/client';

export function createQueryClient(): QueryClient {
  const onError = (error: unknown) => noticeEndedSession(client, error);
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        // One retry for connection problems only. Repeating a refused request does not help.
        retry: (count, error) => count < 1 && error instanceof ApiError && error.kind === 'network',
        staleTime: 60_000,
        gcTime: 10 * 60_000,
        refetchOnWindowFocus: false,
      },
      mutations: { retry: false },
    },
  });
  return client;
}
