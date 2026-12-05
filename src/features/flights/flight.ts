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
