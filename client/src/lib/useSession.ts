import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, fetchMe, signOut } from './api';

export const SESSION_KEY = ['me'];

/** Who is signed in. `data` is null when nobody is. */
export function useSession() {
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: async ({ signal }) => {
      try {
        return await fetchMe(signal);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: Infinity,
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      queryClient.setQueryData(SESSION_KEY, null);
      // Nothing the last person saw may stay in memory for the next one.
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== SESSION_KEY[0] });
    },
  });
}
