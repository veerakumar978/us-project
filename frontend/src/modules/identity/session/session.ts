import {
  type QueryClient,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { ApiError } from '../../../shared/api/client';
import {
  type Account,
  type DemoCode,
  getOwnProfile,
  getSession,
  register,
  type Session,
  signIn,
  signOut,
  verifyCode,
} from '../../../shared/api/identity';

export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: ({ signal }) => getSession(signal),
  staleTime: 60_000,
  gcTime: Infinity,
});

export const ownProfileQuery = queryOptions({
  queryKey: ['private', 'profile'],
  queryFn: ({ signal }) => getOwnProfile(signal),
});

const DEMO_CODE = ['demo-code'];
const ENDED = ['session-ended'];

export const useSession = () => useQuery(sessionQuery);

export function updateAccount(client: QueryClient, user: Account) {
  client.setQueryData<Session>(sessionQuery.queryKey, (old) => ({
    demoMode: old?.demoMode ?? false,
    user,
  }));
}

/** Removes the previous person's data from memory whenever the signed-in person changes. */
function changePerson(client: QueryClient, user: Account | null) {
  client.removeQueries({ queryKey: ['private'] });
  client.setQueryData(ENDED, false);
  client.setQueryData<Session>(sessionQuery.queryKey, (old) => ({
    demoMode: old?.demoMode ?? false,
    user,
  }));
}

export function useSignIn() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: signIn,
    onSuccess: ({ user }) => changePerson(client, user),
  });
}

export function useRegister() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: register,
    onSuccess: ({ user, verification }) => {
      rememberDemoCode(client, verification);
      changePerson(client, user);
    },
  });
}

export function useVerify() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: verifyCode,
    onSuccess: ({ user }) => {
      client.removeQueries({ queryKey: DEMO_CODE });
      changePerson(client, user);
    },
  });
}

export function useSignOut() {
  const client = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async () => {
      try {
        await signOut();
      } catch (error) {
        // The session had already ended, which is what the person wanted.
        if (!(error instanceof ApiError) || error.code !== 'NOT_SIGNED_IN') throw error;
      }
    },
    onSuccess: async () => {
      // Leaves the private page first. Its guard would otherwise ask the person to sign in again.
      await navigate('/', { state: { leave: true }, flushSync: true });
      changePerson(client, null);
    },
  });
}

/** The code is kept in memory only. After a reload the person asks for a new one. */
export const rememberDemoCode = (client: QueryClient, code: DemoCode) =>
  client.setQueryData(DEMO_CODE, code);
export const useDemoCode = () =>
  useQuery<DemoCode | null>({
    queryKey: DEMO_CODE,
    queryFn: () => null,
    enabled: false,
    gcTime: Infinity,
  }).data;

/** Called for every failed request. The server decides when a session is over. */
export function noticeEndedSession(client: QueryClient, error: unknown) {
  if (!(error instanceof ApiError) || error.code !== 'NOT_SIGNED_IN') return;
  if (!client.getQueryData(sessionQuery.queryKey)?.user) return;
  changePerson(client, null);
  client.setQueryData(ENDED, true);
}
export const useSessionEnded = () =>
  useQuery({ queryKey: ENDED, queryFn: () => false, enabled: false, gcTime: Infinity }).data ===
  true;
