import { ApiError } from './api-error';
import { buildFlightListQueryString, fetchFlightById, fetchFlightList } from './flights-api';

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
    const body = { items: [], meta: { page: 1, total: 0 } };
    fetchMock.mockResolvedValue(jsonResponse(200, body));

    const result = await fetchFlightList({ page: 1, limit: 8, sort: 'price', onlyDirect: true });

    expect(result).toBe(body);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toMatch(
      /\/flights\?page=1&limit=8&sort=price&onlyDirect=true$/,
    );
  });

  it('passes the abort signal through so a request can be cancelled', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { items: [], meta: {} }));
    const controller = new AbortController();

    await fetchFlightList({ page: 1 }, controller.signal);

    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBe(controller.signal);
  });

  it('requests a single flight by its encoded id', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { item: { id: 'FL013' } }));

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
});
