import type {
  Airport,
  FlightDetailResponse,
  FlightDto,
  FlightListMeta,
  FlightListResponse,
} from './flight.types';

/**
 * Runtime checks for what the service sends.
 *
 * TypeScript types describe what we expect, not what arrives. A response is data
 * from outside the app, so it is checked once at the boundary; past this point the
 * rest of the code can rely on the types. A response that does not match is reported
 * as an error the user can retry, instead of crashing a screen while rendering.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isAirport(value: unknown): value is Airport {
  return (
    isRecord(value) &&
    isNonEmptyString(value.code) &&
    typeof value.city === 'string' &&
    typeof value.name === 'string'
  );
}

export function isFlightDto(value: unknown): value is FlightDto {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.flightNumber) &&
    isNonEmptyString(value.airline) &&
    isAirport(value.origin) &&
    isAirport(value.destination) &&
    isTimestamp(value.departureAt) &&
    isTimestamp(value.arrivalAt) &&
    isNonNegativeInteger(value.durationMinutes) &&
    (value.stops === 0 || value.stops === 1) &&
    isNonNegativeInteger(value.priceMinor) &&
    isNonEmptyString(value.currency) &&
    (value.baggageKg === null || isNonNegativeInteger(value.baggageKg))
  );
}

function isFlightListMeta(value: unknown): value is FlightListMeta {
  return (
    isRecord(value) &&
    isNonNegativeInteger(value.page) &&
    isNonNegativeInteger(value.total) &&
    typeof value.hasMore === 'boolean'
  );
}

export function isFlightListResponse(value: unknown): value is FlightListResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isFlightDto) &&
    isFlightListMeta(value.meta)
  );
}

export function isFlightDetailResponse(value: unknown): value is FlightDetailResponse {
  return isRecord(value) && isFlightDto(value.item);
}
