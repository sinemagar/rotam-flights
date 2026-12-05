import { ApiError } from './api-error';
import type { ApiErrorResponse } from './flight.types';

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
 * GET a JSON resource. Every failure surfaces as an `ApiError`, except aborts:
 * a cancelled request is not an error the user should hear about, so it is rethrown as is.
 */
export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  } catch (error) {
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

  if (body === undefined) {
    throw new ApiError({
      kind: 'invalid-response',
      status: response.status,
      message: 'Response body is not valid JSON',
    });
  }

  return body as T;
}
