/**
 * What the body of the list screen shows. Exactly one of these is active at a time,
 * so loading, error and empty can never be rendered on top of each other.
 */
export type FlightListStatus = 'loading' | 'error' | 'empty' | 'content';

/** What the footer under the loaded flights shows. Only meaningful for `content`. */
export type FlightListFooterStatus = 'idle' | 'loading-more' | 'load-more-error' | 'end';

type FlightListQuerySnapshot = {
  hasData: boolean;
  itemCount: number;
  isError: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
};

export function deriveFlightListStatus(snapshot: FlightListQuerySnapshot): FlightListStatus {
  if (!snapshot.hasData) {
    return snapshot.isError ? 'error' : 'loading';
  }
  return snapshot.itemCount === 0 ? 'empty' : 'content';
}

export function deriveFlightListFooterStatus(
  snapshot: FlightListQuerySnapshot,
): FlightListFooterStatus {
  if (snapshot.isFetchingNextPage) return 'loading-more';
  // Data is already on screen, so an error here can only come from loading a further page.
  if (snapshot.hasData && snapshot.isError) return 'load-more-error';
  if (!snapshot.hasNextPage) return 'end';
  return 'idle';
}
