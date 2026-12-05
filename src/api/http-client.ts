import { ApiError } from './api-error';
import type { ApiErrorResponse } from './flight.types';

/** A request that has not answered by now is treated as failed, so no screen waits forever. */
export const REQUEST_TIMEOUT_MS = 15_000;

type GetJsonOptions<T> = {
  /** Confirms the body has the expected shape before it is handed to the app. */
  validate: (body: unknown) => body is T;
  /** Lets the caller cancel the request, e.g. when the user changes a filter. */
  signal?: AbortSignal;
};

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function isApiErrorResponse(body: unknown): body is ApiErrorResponse {
  if (typeof body !== 'object' || body === null || !('error' in body)) {
    return false;
  }
  const { error } = body as { error: unknown };
  return typeof error === 'object' && error !== null && 'code' in error && 'message' in error;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/**
 * GET a JSON resource. Every failure surfaces as an `ApiError`, except a cancellation
 * by the caller: that is not an error the user should hear about, so it is rethrown as is.
 */
export async function getJson<T>(url: string, { validate, signal }: GetJsonOptions<T>): Promise<T> {
  // One controller serves both ways a request can be stopped: the caller's signal and the timeout.
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  try {
    let response: Response;
    try {
      response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
    } catch (error) {
      if (timedOut) {
        throw new ApiError({ kind: 'timeout', message: 'Request timed out' });
      }
      if (isAbortError(error)) {
        throw error;
      }
      throw new ApiError({ kind: 'network', message: 'Network request failed' });
    }

    const body = await readJson(response);

    if (!response.ok) {
      const serverError = isApiErrorResponse(body) ? body.error : undefined;
      throw new ApiError({
        kind: 'http',
        status: response.status,
        code: serverError?.code,
        message: serverError?.message ?? `Request failed with status ${response.status}`,
      });
    }

    if (!validate(body)) {
      throw new ApiError({
        kind: 'invalid-response',
        status: response.status,
        message: 'Response body does not match the service contract',
      });
    }

    return body;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', forwardAbort);
  }
}
