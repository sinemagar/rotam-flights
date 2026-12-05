import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { resolveApiBaseUrl } from './api-base-url';
import { isFlightDetailResponse, isFlightListResponse } from './flight-response-guards';
import type { FlightDetailResponse, FlightListQuery, FlightListResponse } from './flight.types';
import { getJson } from './http-client';

const baseUrl = resolveApiBaseUrl({
  envUrl: process.env.EXPO_PUBLIC_API_URL,
  devServerHost: Constants.expoConfig?.hostUri,
  platform: Platform.OS,
});

/**
 * Serializes a list query into the query string the service expects.
 * Parameters are written in a fixed order so the same query always yields the same URL.
 * Undefined fields are left out and fall back to the server defaults.
 */
export function buildFlightListQueryString(query: FlightListQuery): string {
  const params: [string, string][] = [];

  if (query.page !== undefined) params.push(['page', String(query.page)]);
  if (query.limit !== undefined) params.push(['limit', String(query.limit)]);
  if (query.sort !== undefined) params.push(['sort', query.sort]);
  if (query.onlyDirect !== undefined) params.push(['onlyDirect', String(query.onlyDirect)]);
  if (query.ids !== undefined && query.ids.length > 0) params.push(['ids', query.ids.join(',')]);

  return params.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&');
}

export function fetchFlightList(
  query: FlightListQuery,
  signal?: AbortSignal,
): Promise<FlightListResponse> {
  const queryString = buildFlightListQueryString(query);
  const url = queryString ? `${baseUrl}/flights?${queryString}` : `${baseUrl}/flights`;
  return getJson(url, { validate: isFlightListResponse, signal });
}

export function fetchFlightById(id: string, signal?: AbortSignal): Promise<FlightDetailResponse> {
  return getJson(`${baseUrl}/flights/${encodeURIComponent(id)}`, {
    validate: isFlightDetailResponse,
    signal,
  });
}
