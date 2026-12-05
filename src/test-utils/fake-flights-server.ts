import type { FlightDto, FlightListResponse, FlightSort } from '@/api/flight.types';

import flightsFixture from '../../case-kit/flights.json';

const ALL_FLIGHTS = flightsFixture as FlightDto[];

type ListParams = {
  sort: FlightSort;
  onlyDirect: boolean;
};

export type RecordedListRequest = ListParams & { page: number; limit: number };

/** The order the real service guarantees: sort key, then departure time, then id. */
export function expectedFlights({ sort, onlyDirect }: ListParams): FlightDto[] {
  const key = sort === 'duration' ? 'durationMinutes' : 'priceMinor';
  return ALL_FLIGHTS.filter((flight) => !onlyDirect || flight.stops === 0).sort(
    (a, b) =>
      a[key] - b[key] || a.departureAt.localeCompare(b.departureAt) || a.id.localeCompare(b.id),
  );
}

function jsonResponse(status: number, body: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

/**
 * Replaces `fetch` with an in-memory implementation of the case-kit contract,
 * backed by the same `flights.json`. Tests drive the app through real HTTP-shaped
 * requests and can reproduce the service's debug scenarios (fail once, empty, slow).
 */
export function installFakeFlightsServer() {
  const listRequests: RecordedListRequest[] = [];
  const detailRequests: string[] = [];
  const idsRequests: string[][] = [];
  let idsFailuresLeft = 0;
  let overrides: Record<string, Partial<FlightDto>> = {};
  let failuresLeft = 0;
  let detailFailuresLeft = 0;
  let forceEmpty = false;
  let held: (() => void)[] | null = null;

  function handle(url: URL): Response {
    if (url.pathname !== '/flights') {
      const id = decodeURIComponent(url.pathname.replace('/flights/', ''));
      detailRequests.push(id);
      if (detailFailuresLeft > 0) {
        detailFailuresLeft -= 1;
        return jsonResponse(500, {
          error: { code: 'FLIGHTS_UNAVAILABLE', message: 'Uçuşlar yüklenemedi.' },
        });
      }
      const item = ALL_FLIGHTS.find((flight) => flight.id === id);
      return item
        ? jsonResponse(200, { item })
        : jsonResponse(404, { error: { code: 'FLIGHT_NOT_FOUND', message: 'not found' } });
    }

    const idsParam = url.searchParams.get('ids');
    if (idsParam !== null) {
      const ids = idsParam.split(',');
      idsRequests.push(ids);
      if (idsFailuresLeft > 0) {
        idsFailuresLeft -= 1;
        return jsonResponse(500, {
          error: { code: 'FLIGHTS_UNAVAILABLE', message: 'Uçuşlar yüklenemedi.' },
        });
      }
      // Unknown ids are skipped silently, as the contract says.
      const items = ALL_FLIGHTS.filter((flight) => ids.includes(flight.id)).map((flight) => ({
        ...flight,
        ...overrides[flight.id],
      }));
      return jsonResponse(200, {
        items,
        meta: {
          page: 1,
          limit: 50,
          total: items.length,
          totalPages: 1,
          hasMore: false,
          sort: 'price',
          onlyDirect: false,
        },
      });
    }

    const sort = (url.searchParams.get('sort') ?? 'price') as FlightSort;
    const onlyDirect = url.searchParams.get('onlyDirect') === 'true';
    const page = Number(url.searchParams.get('page') ?? 1);
    const limit = Number(url.searchParams.get('limit') ?? 8);
    listRequests.push({ sort, onlyDirect, page, limit });

    if (failuresLeft > 0) {
      failuresLeft -= 1;
      return jsonResponse(500, {
        error: { code: 'FLIGHTS_UNAVAILABLE', message: 'Uçuşlar yüklenemedi.' },
      });
    }

    const rows = forceEmpty ? [] : expectedFlights({ sort, onlyDirect });
    const start = (page - 1) * limit;
    const body: FlightListResponse = {
      items: rows.slice(start, start + limit),
      meta: {
        page,
        limit,
        total: rows.length,
        totalPages: Math.max(1, Math.ceil(rows.length / limit)),
        hasMore: start + limit < rows.length,
        sort,
        onlyDirect,
      },
    };
    return jsonResponse(200, body);
  }

  globalThis.fetch = jest.fn(async (input: RequestInfo | URL) => {
    // The request is recorded and answered when it arrives; only delivery can be delayed.
    const response = handle(new URL(String(input)));
    if (held) {
      const queue = held;
      await new Promise<void>((resolve) => queue.push(resolve));
    }
    return response;
  }) as unknown as typeof fetch;

  return {
    /** Every `GET /flights` request received so far, in order. */
    listRequests,
    /** Id lists requested through `GET /flights?ids=`, in order. */
    idsRequests,
    failNextIdsRequests(count = 1) {
      idsFailuresLeft = count;
    },
    /** Makes the service return changed data for a flight, e.g. a new price. */
    setFlightOverride(id: string, changes: Partial<FlightDto>) {
      overrides = { ...overrides, [id]: changes };
    },
    /** Ids requested through `GET /flights/:id`, in order. */
    detailRequests,
    failNextDetailRequests(count = 1) {
      detailFailuresLeft = count;
    },
    /** Like `/debug/fail-once`, for the next `count` list requests. */
    failNextListRequests(count = 1) {
      failuresLeft = count;
    },
    /** Like `/debug/empty?value=on|off`. */
    setForceEmpty(value: boolean) {
      forceEmpty = value;
    },
    /** Keeps responses pending until `releaseResponses` is called. */
    holdResponses() {
      held = [];
    },
    /**
     * Delivers the held responses. `newest-first` hands them back in the opposite
     * order of the requests, like `/debug/mode?value=race` can.
     */
    releaseResponses(order: 'oldest-first' | 'newest-first' = 'oldest-first') {
      const queue = held ?? [];
      held = null;
      (order === 'newest-first' ? [...queue].reverse() : queue).forEach((resolve) => resolve());
    },
  };
}
