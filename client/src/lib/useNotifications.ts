import { useQuery } from '@tanstack/react-query';
import { fetchNotifications } from './api';

/** Notifications for one order or for all. Checks often while a message is on its way. */
export function useNotifications(reference?: string) {
  return useQuery({
    queryKey: ['notifications', reference ?? 'all'],
    queryFn: ({ signal }) => fetchNotifications(reference, signal),
    refetchInterval: ({ state }) =>
      state.data?.notifications.some(({ status }) => status === 'PENDING') ? 1000 : 5000,
  });
}
