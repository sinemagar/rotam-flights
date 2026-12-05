import { deriveFlightListFooterStatus, deriveFlightListStatus } from './flight-list-state';

const base = {
  hasData: false,
  itemCount: 0,
  isError: false,
  isFetchingNextPage: false,
  hasNextPage: false,
};

describe('deriveFlightListStatus', () => {
  it('is loading until the first response arrives', () => {
    expect(deriveFlightListStatus(base)).toBe('loading');
  });

  it('is error when the first load fails', () => {
    expect(deriveFlightListStatus({ ...base, isError: true })).toBe('error');
  });

  it('is empty when the server returns no flights', () => {
    expect(deriveFlightListStatus({ ...base, hasData: true })).toBe('empty');
  });

  it('stays content when a further page fails, so loaded flights remain visible', () => {
    expect(deriveFlightListStatus({ ...base, hasData: true, itemCount: 8, isError: true })).toBe(
      'content',
    );
  });
});

describe('deriveFlightListFooterStatus', () => {
  const loaded = { ...base, hasData: true, itemCount: 8 };

  it('is idle while more pages are available', () => {
    expect(deriveFlightListFooterStatus({ ...loaded, hasNextPage: true })).toBe('idle');
  });

  it('shows progress while the next page is in flight', () => {
    expect(
      deriveFlightListFooterStatus({ ...loaded, hasNextPage: true, isFetchingNextPage: true }),
    ).toBe('loading-more');
  });

  it('shows the inline error when the next page failed', () => {
    expect(deriveFlightListFooterStatus({ ...loaded, hasNextPage: true, isError: true })).toBe(
      'load-more-error',
    );
  });

  it('marks the end when the server reports no more pages', () => {
    expect(deriveFlightListFooterStatus(loaded)).toBe('end');
  });
});
