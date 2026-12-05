import { formatDuration } from './format-duration';
import { formatPrice } from './format-price';

describe('formatPrice', () => {
  it('converts kuruş to lira with Turkish separators', () => {
    expect(formatPrice(355000, 'TRY')).toBe('3.550,00 TL');
    expect(formatPrice(189900, 'TRY')).toBe('1.899,00 TL');
  });

  it('keeps the fractional part and handles small and large amounts', () => {
    expect(formatPrice(99, 'TRY')).toBe('0,99 TL');
    expect(formatPrice(123456789, 'TRY')).toBe('1.234.567,89 TL');
  });

  it('falls back to the currency code when no label is known', () => {
    expect(formatPrice(150000, 'EUR')).toBe('1.500,00 EUR');
  });
});

describe('formatDuration', () => {
  it('splits minutes into hours and minutes', () => {
    expect(formatDuration(70)).toBe('1 sa 10 dk');
    expect(formatDuration(185)).toBe('3 sa 5 dk');
  });

  it('omits the part that is zero', () => {
    expect(formatDuration(60)).toBe('1 sa');
    expect(formatDuration(45)).toBe('45 dk');
  });
});
