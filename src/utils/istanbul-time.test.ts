import { calendarDayDifference, formatDate, formatTime } from './istanbul-time';

describe('istanbul-time', () => {
  it('formats the time as written in the +03:00 timestamp', () => {
    expect(formatTime('2026-10-15T07:05:00+03:00')).toBe('07:05');
    expect(formatTime('2026-10-15T23:20:00+03:00')).toBe('23:20');
  });

  it('converts other offsets to Istanbul time instead of trusting the device zone', () => {
    // 21:45 UTC is 00:45 the next day in Istanbul.
    expect(formatTime('2026-10-15T21:45:00Z')).toBe('00:45');
    expect(formatDate('2026-10-15T21:45:00Z')).toBe('16 Ekim 2026, Cuma');
  });

  it('formats the date with Turkish month and weekday names', () => {
    expect(formatDate('2026-10-15T07:05:00+03:00')).toBe('15 Ekim 2026, Perşembe');
    expect(formatDate('2026-10-16T00:45:00+03:00')).toBe('16 Ekim 2026, Cuma');
  });

  it('counts calendar days between departure and arrival', () => {
    expect(calendarDayDifference('2026-10-15T07:05:00+03:00', '2026-10-15T08:15:00+03:00')).toBe(0);
    expect(calendarDayDifference('2026-10-15T23:20:00+03:00', '2026-10-16T00:45:00+03:00')).toBe(1);
  });

  it('rejects a malformed timestamp instead of printing NaN', () => {
    expect(() => formatTime('not-a-date')).toThrow(RangeError);
  });
});
