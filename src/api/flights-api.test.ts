import { ApiError } from './api-error';
import type { FlightDto } from './flight.types';
import { buildFlightListQueryString, fetchFlightById, fetchFlightList } from './flights-api';
import { REQUEST_TIMEOUT_MS } from './http-client';

import flightsFixture from '../../case-kit/flights.json';

const validFlight = (flightsFixture as FlightDto[])[0]!;
const validMeta = { page: 1, limit: 8, total: 1, totalPages: 1, hasMore: false };

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe('buildFlightListQueryString', () => {
  it('serializes page, limit, sort and onlyDirect in a stable order', () => {
    expect(
      buildFlightListQueryString({ page: 1, limit: 8, sort: 'price', onlyDirect: false }),
    ).toBe('page=1&limit=8&sort=price&onlyDirect=false');
  });

  it('reflects the selected sort and the direct-only filter', () => {
    expect(
      buildFlightListQueryString({ page: 2, limit: 8, sort: 'duration', onlyDirect: true }),
    ).toBe('page=2&limit=8&sort=duration&onlyDirect=true');
  });

  it('joins ids with an encoded comma and omits fields that were not given', () => {
    expect(buildFlightListQueryString({ ids: ['FL001', 'FL007'] })).toBe('ids=FL001%2CFL007');
    expect(buildFlightListQueryString({})).toBe('');
  });
});

describe('flights api', () => {
  const fetchMock = jest.fn<Promise<Response>, [string, RequestInit?]>();

  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  it('requests the list endpoint with the serialized query and returns the body', async () => {
    const body = { items: [validFlight], meta: validMeta };
    fetchMock.mockResolvedValue(jsonResponse(200, body));

    const result = await fetchFlightList({ page: 1, limit: 8, sort: 'price', onlyDirect: true });

    expect(result).toBe(body);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toMatch(
      /\/flights\?page=1&limit=8&sort=price&onlyDirect=true$/,
    );
  });

  it('passes the abort signal through so a request can be cancelled', async () => {
    // The request stays pending until its signal is aborted, like a real slow request.
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })),
          );
        }),
    );
    const controller = new AbortController();

    const request = fetchFlightList({ page: 1 }, controller.signal);
    controller.abort();

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('requests a single flight by its encoded id', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { item: validFlight }));

    await fetchFlightById('FL013');

    expect(fetchMock.mock.calls[0]?.[0]).toMatch(/\/flights\/FL013$/);
  });

  it('maps a contract error body to an ApiError with status and code', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(500, {
        error: { code: 'FLIGHTS_UNAVAILABLE', message: 'Uçuşlar yüklenemedi.' },
      }),
    );

    const error = await fetchFlightList({ page: 1 }).catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: 'http', status: 500, code: 'FLIGHTS_UNAVAILABLE' });
  });

  it('maps a failed connection to a network ApiError', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    await expect(fetchFlightList({ page: 1 })).rejects.toMatchObject({
      name: 'ApiError',
      kind: 'network',
    });
  });

  it('rethrows an aborted request untouched instead of reporting it as a failure', async () => {
    const abortError = Object.assign(new Error('Aborted'), { name: 'AbortError' });
    fetchMock.mockRejectedValue(abortError);

    await expect(fetchFlightList({ page: 1 })).rejects.toBe(abortError);
  });

  it('rejects a response that does not match the contract instead of passing it on', async () => {
    const malformed = [
      { items: 'not-a-list', meta: validMeta },
      { items: [{ ...validFlight, departureAt: 'yesterday' }], meta: validMeta },
      { items: [{ ...validFlight, priceMinor: '189900' }], meta: validMeta },
      { items: [{ ...validFlight, origin: null }], meta: validMeta },
      { items: [validFlight] },
    ];

    for (const body of malformed) {
      fetchMock.mockResolvedValue(jsonResponse(200, body));
      await expect(fetchFlightList({ page: 1 })).rejects.toMatchObject({
        name: 'ApiError',
        kind: 'invalid-response',
      });
    }
  });

  it('accepts both "not included" (0) and "unknown" (null) baggage as valid', async () => {
    const items = [
      { ...validFlight, baggageKg: 0 },
      { ...validFlight, baggageKg: null },
    ];
    fetchMock.mockResolvedValue(jsonResponse(200, { items, meta: validMeta }));

    await expect(fetchFlightList({ page: 1 })).resolves.toMatchObject({ items });
  });

  it('gives up with a timeout error when the server never answers', async () => {
    jest.useFakeTimers();
    try {
      fetchMock.mockImplementation(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () =>
              reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })),
            );
          }),
      );

      const request = fetchFlightList({ page: 1 }).catch((thrown: unknown) => thrown);
      await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);

      expect(await request).toMatchObject({ name: 'ApiError', kind: 'timeout' });
    } finally {
      jest.useRealTimers();
    }
  });
});
