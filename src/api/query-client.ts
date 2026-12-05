import { QueryClient } from '@tanstack/react-query';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // A failed request is shown to the user with an explicit "Tekrar dene" action
        // instead of being retried silently in the background.
        retry: false,
        // Flight data only changes when the user changes the query, so a cached
        // result never needs a background refetch.
        staleTime: Infinity,
      },
    },
  });
}
