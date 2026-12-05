import { buildFlightListQueryString } from '@/api/flights-api';

import {
  DEFAULT_FLIGHT_LIST_FILTERS,
  FLIGHT_LIST_PAGE_SIZE,
  toFlightListQuery,
} from './flight-list-filters';

describe('flight list filters', () => {
  it('defaults to cheapest first with the direct-only filter off', () => {
    expect(DEFAULT_FLIGHT_LIST_FILTERS).toEqual({ sort: 'price', onlyDirect: false });
    expect(FLIGHT_LIST_PAGE_SIZE).toBe(8);
  });

  it('produces the request parameters for the default first page', () => {
    const query = toFlightListQuery(DEFAULT_FLIGHT_LIST_FILTERS, 1);

    expect(buildFlightListQueryString(query)).toBe('page=1&limit=8&sort=price&onlyDirect=false');
  });

  it('sends the chosen sort and filter to the server for any page', () => {
    const query = toFlightListQuery({ sort: 'duration', onlyDirect: true }, 3);

    expect(buildFlightListQueryString(query)).toBe('page=3&limit=8&sort=duration&onlyDirect=true');
  });
});
