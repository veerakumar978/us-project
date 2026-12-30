import { useMutation, useQueryClient } from '@tanstack/react-query';
import { saveProfile } from '../../../shared/api/identity';
import { useAccount } from '../session/accountContext';
import { ownProfileQuery, updateAccount } from '../session/session';

/** Saves the shared profile and shows the new name everywhere at once. */
export function useSaveProfile() {
  const client = useQueryClient();
  const account = useAccount();
  return useMutation({
    mutationFn: saveProfile,
    onSuccess: (profile) => {
      client.setQueryData(ownProfileQuery.queryKey, profile);
      void client.invalidateQueries({ queryKey: ['private', 'person', account.id] });
      updateAccount(client, { ...account, displayName: profile.displayName });
    },
  });
}
