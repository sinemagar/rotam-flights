import type { FlightListFilters } from './flight-list-filters';

/**
 * Cache keys for flight queries.
 *
 * The filters are part of the list key, so each sort/filter combination owns a
 * separate cache entry with its own pages. Changing a filter therefore starts from
 * page 1 by construction, and a late response for an old combination can only land
 * in that old entry — never in the list the user is looking at.
 */
export const flightQueryKeys = {
  all: ['flights'] as const,
  /** Prefix shared by every list entry, whatever its filters. */
  lists: ['flights', 'list'] as const,
  list: (filters: FlightListFilters) =>
    [...flightQueryKeys.lists, { sort: filters.sort, onlyDirect: filters.onlyDirect }] as const,
  detail: (id: string) => [...flightQueryKeys.all, 'detail', id] as const,
};
