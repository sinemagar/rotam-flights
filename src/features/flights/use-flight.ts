import { type InfiniteData, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, getErrorMessage } from '@/api/api-error';
import type { FlightDetailResponse, FlightListResponse } from '@/api/flight.types';
import { fetchFlightById } from '@/api/flights-api';

import { type Flight, toFlight } from './flight';
import { flightQueryKeys } from './flight-query-keys';

export type FlightDetailViewModel = {
  flight: Flight | undefined;
  isLoading: boolean;
  /** True when the server says the flight does not exist; retrying cannot help. */
  isNotFound: boolean;
  errorMessage: string | undefined;
  retry: () => void;
};

/**
 * A single flight by id.
 *
 * A flight opened from the list is already in the list cache, so it is shown
 * straight from there without another request. Otherwise it is fetched by id.
 */
export function useFlight(id: string): FlightDetailViewModel {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: flightQueryKeys.detail(id),
    queryFn: ({ signal }) => fetchFlightById(id, signal),
    select: (response) => toFlight(response.item),
    initialData: (): FlightDetailResponse | undefined => {
      const loadedLists = queryClient.getQueriesData<InfiniteData<FlightListResponse>>({
        queryKey: flightQueryKeys.lists,
      });
      for (const [, list] of loadedLists) {
        const item = list?.pages.flatMap((page) => page.items).find((dto) => dto.id === id);
        if (item) return { item };
      }
      return undefined;
    },
  });

  return {
    flight: query.data,
    isLoading: query.isPending,
    isNotFound: query.error instanceof ApiError && query.error.code === 'FLIGHT_NOT_FOUND',
    errorMessage: query.isError ? getErrorMessage(query.error) : undefined,
    retry: () => void query.refetch({ cancelRefetch: false }),
  };
}
