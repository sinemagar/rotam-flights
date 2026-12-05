const CURRENCY_LABELS: Record<string, string> = {
  TRY: 'TL',
};

/**
 * Formats a minor-unit amount (kuruş) with Turkish separators.
 * `355000` → `3.550,00 TL`
 *
 * Written by hand instead of `Intl.NumberFormat` so the output does not depend on
 * the JS engine's locale data and stays identical on device and in tests.
 */
export function formatPrice(amountMinor: number, currency: string): string {
  const sign = amountMinor < 0 ? '-' : '';
  const absolute = Math.abs(Math.round(amountMinor));
  const major = Math.floor(absolute / 100);
  const minor = absolute % 100;

  const groupedMajor = String(major).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const label = CURRENCY_LABELS[currency] ?? currency;

  return `${sign}${groupedMajor},${String(minor).padStart(2, '0')} ${label}`;
}
