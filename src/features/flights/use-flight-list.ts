import { type InfiniteData, useInfiniteQuery } from '@tanstack/react-query';

import { getErrorMessage } from '@/api/api-error';
import type { FlightListResponse } from '@/api/flight.types';
import { fetchFlightList } from '@/api/flights-api';

import { type Flight, toFlight } from './flight';
import { type FlightListFilters, toFlightListQuery } from './flight-list-filters';
import {
  deriveFlightListFooterStatus,
  deriveFlightListStatus,
  type FlightListFooterStatus,
  type FlightListStatus,
} from './flight-list-state';
import { flightQueryKeys } from './flight-query-keys';

type FlightListData = {
  /** All loaded pages, in the order the server returned them. Never re-sorted on the client. */
  flights: Flight[];
  /** Number of results for the current filters, as reported by the server. */
  total: number;
};

function toFlightListData(data: InfiniteData<FlightListResponse>): FlightListData {
  const lastPage = data.pages[data.pages.length - 1];
  return {
    flights: data.pages.flatMap((page) => page.items.map(toFlight)),
    total: lastPage?.meta.total ?? 0,
  };
}

export type FlightListViewModel = {
  status: FlightListStatus;
  footerStatus: FlightListFooterStatus;
  flights: Flight[];
  total: number;
  errorMessage: string | undefined;
  /** Requests the next page. Safe to call repeatedly: the same page is never requested twice. */
  loadMore: () => void;
  /** Repeats whatever failed last: the first load or a further page. */
  retry: () => void;
};

/** Paged flight list for the given filters. Sorting and filtering happen on the server. */
export function useFlightList(filters: FlightListFilters): FlightListViewModel {
  const query = useInfiniteQuery({
    queryKey: flightQueryKeys.list(filters),
    queryFn: ({ pageParam, signal }) =>
      fetchFlightList(toFlightListQuery(filters, pageParam), signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.meta.hasMore ? lastPage.meta.page + 1 : undefined),
    select: toFlightListData,
    // Pages of a filter combination are dropped as soon as the user switches away from
    // it. Coming back to that combination starts again from page 1 instead of restoring
    // a half-scrolled list from the cache.
    gcTime: 0,
  });

  const snapshot = {
    hasData: query.data !== undefined,
    itemCount: query.data?.flights.length ?? 0,
    isError: query.isError,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: query.hasNextPage,
  };

  // `cancelRefetch: false` makes a call that arrives while a page is in flight join that
  // request instead of cancelling and re-sending it. The render-time guards below are not
  // enough on their own: two end-reached events can fire before React re-renders, and both
  // would still see `isFetching === false`.
  const fetchNextPage = () => void query.fetchNextPage({ cancelRefetch: false });

  const loadMore = () => {
    // A page is requested only when there is one, nothing is in flight, and the previous
    // attempt did not fail — after a failure the user decides when to retry.
    if (query.hasNextPage && !query.isFetching && !query.isError) {
      fetchNextPage();
    }
  };

  const retry = () => {
    if (query.data !== undefined) {
      // Pages are on screen, so the failure was a further page: fetch that page again
      // and keep what is loaded.
      fetchNextPage();
    } else {
      void query.refetch({ cancelRefetch: false });
    }
  };

  return {
    status: deriveFlightListStatus(snapshot),
    footerStatus: deriveFlightListFooterStatus(snapshot),
    flights: query.data?.flights ?? [],
    total: query.data?.total ?? 0,
    errorMessage: query.isError ? getErrorMessage(query.error) : undefined,
    loadMore,
    retry,
  };
}
