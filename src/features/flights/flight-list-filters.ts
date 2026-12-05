import type { FlightListQuery, FlightSort } from '@/api/flight.types';

/** What the user can change on the list screen. */
export type FlightListFilters = {
  sort: FlightSort;
  onlyDirect: boolean;
};

export const DEFAULT_FLIGHT_LIST_FILTERS: FlightListFilters = {
  sort: 'price',
  onlyDirect: false,
};

export const FLIGHT_LIST_PAGE_SIZE = 8;

/**
 * The request for one page of the list. Filtering and sorting are done by the
 * server, so every filter is always sent explicitly rather than relying on defaults.
 */
export function toFlightListQuery(filters: FlightListFilters, page: number): FlightListQuery {
  return {
    page,
    limit: FLIGHT_LIST_PAGE_SIZE,
    sort: filters.sort,
    onlyDirect: filters.onlyDirect,
  };
}
