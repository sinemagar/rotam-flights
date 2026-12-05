import { useQuery } from '@tanstack/react-query';

import { fetchFlightList } from '@/api/flights-api';
import { toFlight } from '@/features/flights/flight';

import { favoritesStore, useFavoritesHydrated, useHasFavorites } from './favorites-store';

/** The service accepts at most this many ids in one request. */
const MAX_IDS_PER_REQUEST = 50;

/**
 * Brings saved favorites up to date, once per app session.
 *
 * A favorite is stored as a full copy of the flight, so the favorites screen opens
 * instantly and works offline. The price in that copy can go stale, though. This
 * fetches the saved flights in a single request (`GET /flights?ids=`) and replaces
 * the copies that changed. It is best effort: while it runs, and if it fails, the
 * saved copies stay on screen, so there is no loading or error state to show.
 */
export function useRefreshFavorites(): void {
  const hydrated = useFavoritesHydrated();
  const hasFavorites = useHasFavorites();

  useQuery({
    queryKey: ['favorites', 'refresh'],
    enabled: hydrated && hasFavorites,
    queryFn: async ({ signal }) => {
      const ids = favoritesStore
        .getState()
        .favorites.slice(0, MAX_IDS_PER_REQUEST)
        .map((favorite) => favorite.flight.id);

      const response = await fetchFlightList({ ids, limit: MAX_IDS_PER_REQUEST }, signal);
      favoritesStore.getState().refresh(response.items.map(toFlight));
      return response.items.length;
    },
  });
}
