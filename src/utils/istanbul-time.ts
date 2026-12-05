/**
 * The service contract says every timestamp must be shown in Europe/Istanbul,
 * regardless of the device time zone. Türkiye has used a fixed UTC+3 offset with
 * no daylight saving since 2016, so the conversion is a constant shift. Reading the
 * shifted instant through the UTC getters keeps the device time zone out of the result.
 */
const ISTANBUL_UTC_OFFSET_MS = 3 * 60 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const MONTH_NAMES = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const;

const WEEKDAY_NAMES = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
] as const;

function toIstanbulClock(isoDateTime: string): Date {
  const epochMs = Date.parse(isoDateTime);
  if (Number.isNaN(epochMs)) {
    throw new RangeError(`Invalid ISO date-time: ${isoDateTime}`);
  }
  return new Date(epochMs + ISTANBUL_UTC_OFFSET_MS);
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** `2026-10-15T07:05:00+03:00` → `07:05` */
export function formatTime(isoDateTime: string): string {
  const clock = toIstanbulClock(isoDateTime);
  return `${pad(clock.getUTCHours())}:${pad(clock.getUTCMinutes())}`;
}

/** `2026-10-15T07:05:00+03:00` → `15 Ekim 2026, Perşembe` */
export function formatDate(isoDateTime: string): string {
  const clock = toIstanbulClock(isoDateTime);
  const month = MONTH_NAMES[clock.getUTCMonth()];
  const weekday = WEEKDAY_NAMES[clock.getUTCDay()];
  return `${clock.getUTCDate()} ${month} ${clock.getUTCFullYear()}, ${weekday}`;
}

/**
 * Number of calendar days (in Istanbul) between two instants.
 * A flight departing 23:20 and landing 00:45 yields `1`.
 */
export function calendarDayDifference(fromIso: string, toIso: string): number {
  const fromDay = Math.floor(toIstanbulClock(fromIso).getTime() / MS_PER_DAY);
  const toDay = Math.floor(toIstanbulClock(toIso).getTime() / MS_PER_DAY);
  return toDay - fromDay;
}
