import type { FlightDto } from '@/api/flight.types';

import flightsFixture from '../../../case-kit/flights.json';
import { toFlight } from './flight';
import { getBaggageLabel, getStopsLabel } from './flight-labels';

const flights = flightsFixture as FlightDto[];

function flightById(id: string) {
  const dto = flights.find((flight) => flight.id === id);
  if (!dto) throw new Error(`Fixture is missing ${id}`);
  return toFlight(dto);
}

describe('toFlight', () => {
  it('keeps "not included" (0 kg) and "unknown" (null) baggage apart', () => {
    // FL004 ships with baggageKg: 0, FL006 with baggageKg: null.
    expect(flightById('FL004').baggage).toEqual({ kind: 'not-included' });
    expect(flightById('FL006').baggage).toEqual({ kind: 'unknown' });
  });

  it('carries the allowance when baggage is included', () => {
    const flight = flights.find((dto) => dto.baggageKg !== null && dto.baggageKg > 0);
    expect(flight).toBeDefined();
    expect(toFlight(flight!).baggage).toEqual({ kind: 'included', kg: flight!.baggageKg });
  });

  it('derives isDirect from the number of stops', () => {
    const direct = flights.find((dto) => dto.stops === 0)!;
    const connecting = flights.find((dto) => dto.stops === 1)!;

    expect(toFlight(direct).isDirect).toBe(true);
    expect(toFlight(connecting).isDirect).toBe(false);
  });

  it('flags a flight that lands on the next calendar day', () => {
    // FL024 departs 23:20 on 15 October and lands 00:45 on 16 October.
    expect(flightById('FL024').arrivalDayOffset).toBe(1);
    expect(flightById('FL001').arrivalDayOffset).toBe(0);
  });
});

describe('flight labels', () => {
  it('words each baggage case differently', () => {
    expect(getBaggageLabel({ kind: 'included', kg: 20 })).toBe('20 kg bagaj dahil');
    expect(getBaggageLabel({ kind: 'not-included' })).toBe('Bagaj dahil değil');
    expect(getBaggageLabel({ kind: 'unknown' })).toBe('Bagaj bilgisi yok');
  });

  it('describes stops in text', () => {
    expect(getStopsLabel({ isDirect: true })).toBe('Direkt');
    expect(getStopsLabel({ isDirect: false })).toBe('Aktarmalı');
  });
});
