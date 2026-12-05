import type { Baggage, Flight } from './flight';

/** User-facing wording for flight facts, kept in one place so every screen says the same thing. */

export function getBaggageLabel(baggage: Baggage): string {
  switch (baggage.kind) {
    case 'included':
      return `${baggage.kg} kg bagaj dahil`;
    case 'not-included':
      return 'Bagaj dahil değil';
    case 'unknown':
      return 'Bagaj bilgisi yok';
  }
}

export function getStopsLabel(flight: Pick<Flight, 'isDirect'>): string {
  return flight.isDirect ? 'Direkt' : 'Aktarmalı';
}
