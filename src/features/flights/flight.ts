import type { Airport, FlightDto } from '@/api/flight.types';
import { calendarDayDifference } from '@/utils/istanbul-time';

/**
 * Baggage allowance as the product understands it.
 *
 * On the wire `baggageKg` overloads one field with three meanings (`20`, `0`, `null`).
 * Modelling them as separate cases means a screen cannot forget that "not included"
 * and "unknown" are different answers.
 */
export type Baggage =
  { kind: 'included'; kg: number } | { kind: 'not-included' } | { kind: 'unknown' };

/** The flight model screens work with. Created from the wire format by `toFlight`. */
export type Flight = {
  id: string;
  flightNumber: string;
  airline: string;
  origin: Airport;
  destination: Airport;
  /** ISO 8601 instants; formatted for display with the `istanbul-time` helpers. */
  departureAt: string;
  arrivalAt: string;
  /** How many calendar days after departure the flight lands (0 = same day). */
  arrivalDayOffset: number;
  durationMinutes: number;
  isDirect: boolean;
  priceMinor: number;
  currency: string;
  baggage: Baggage;
};

function toBaggage(baggageKg: number | null): Baggage {
  if (baggageKg === null) return { kind: 'unknown' };
  if (baggageKg === 0) return { kind: 'not-included' };
  return { kind: 'included', kg: baggageKg };
}

export function toFlight(dto: FlightDto): Flight {
  return {
    id: dto.id,
    flightNumber: dto.flightNumber,
    airline: dto.airline,
    origin: dto.origin,
    destination: dto.destination,
    departureAt: dto.departureAt,
    arrivalAt: dto.arrivalAt,
    arrivalDayOffset: calendarDayDifference(dto.departureAt, dto.arrivalAt),
    durationMinutes: dto.durationMinutes,
    isDirect: dto.stops === 0,
    priceMinor: dto.priceMinor,
    currency: dto.currency,
    baggage: toBaggage(dto.baggageKg),
  };
}

/**
 * Flight ids come from the service (`FL001`…) but also from outside the app: a deep
 * link can put any text in the `flight/[id]` route. Only id-shaped values are accepted.
 */
export function isValidFlightId(id: unknown): id is string {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{1,32}$/.test(id);
}

/**
 * Checks data that claims to be a `Flight` but was not produced by `toFlight` in this
 * run — in practice, favorites read back from device storage.
 */
export function isFlight(value: unknown): value is Flight {
  if (typeof value !== 'object' || value === null) return false;
  const flight = value as Partial<Flight>;
  const isAirport = (airport: Partial<Airport> | undefined) =>
    typeof airport?.code === 'string' &&
    typeof airport.city === 'string' &&
    typeof airport.name === 'string';
  const isTimestamp = (timestamp: unknown) =>
    typeof timestamp === 'string' && !Number.isNaN(Date.parse(timestamp));
  const baggageKind = flight.baggage?.kind;

  return (
    isValidFlightId(flight.id) &&
    typeof flight.flightNumber === 'string' &&
    typeof flight.airline === 'string' &&
    isAirport(flight.origin) &&
    isAirport(flight.destination) &&
    isTimestamp(flight.departureAt) &&
    isTimestamp(flight.arrivalAt) &&
    typeof flight.arrivalDayOffset === 'number' &&
    typeof flight.durationMinutes === 'number' &&
    typeof flight.isDirect === 'boolean' &&
    typeof flight.priceMinor === 'number' &&
    typeof flight.currency === 'string' &&
    (baggageKind === 'not-included' ||
      baggageKind === 'unknown' ||
      (baggageKind === 'included' && typeof flight.baggage?.kg === 'number'))
  );
}
