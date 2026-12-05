import { fireEvent, renderRouter, screen, testRouter, waitFor } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import FavoritesRoute from '@/app/(tabs)/favorites';
import FlightListRoute from '@/app/(tabs)/index';
import RootLayout from '@/app/_layout';
import FlightDetailRoute from '@/app/flight/[id]';
import { favoritesStore } from '@/features/favorites/favorites-store';
import { expectedFlights, installFakeFlightsServer } from '@/test-utils/fake-flights-server';

/**
 * Runs the real route tree (layouts included) instead of a single screen, to check
 * what only navigation can break: the list must survive a visit to the detail screen.
 */
describe('navigating between the list and the detail', () => {
  it('keeps the filter, sort and loaded pages when coming back from the detail', async () => {
    const server = installFakeFlightsServer();
    favoritesStore.setState({ hydrated: true, favorites: [] });
    const shortestDirect = expectedFlights({ sort: 'duration', onlyDirect: true });

    await renderRouter(
      {
        _layout: RootLayout,
        '(tabs)/_layout': TabsLayout,
        '(tabs)/index': FlightListRoute,
        '(tabs)/favorites': FavoritesRoute,
        'flight/[id]': FlightDetailRoute,
      },
      { initialUrl: '/' },
    );

    // Choose a non-default sort and filter, then load a second page.
    await fireEvent.press(await screen.findByRole('radio', { name: 'En kısa süre' }));
    await fireEvent(screen.getByRole('switch', { name: 'Yalnızca direkt' }), 'valueChange', true);
    await screen.findByText(new RegExp(`${shortestDirect.length} uçuş bulundu`));
    await fireEvent(screen.getByTestId('flight-list'), 'endReached');
    await waitFor(() =>
      expect(server.listRequests.at(-1)).toMatchObject({ page: 2, sort: 'duration' }),
    );
    const requestsBeforeDetail = server.listRequests.length;

    // Open a flight, then go back.
    const opened = shortestDirect[0]!;
    await fireEvent.press(screen.getByText(opened.flightNumber));
    expect(await screen.findByText(`Uçuş ${opened.flightNumber}`)).toBeOnTheScreen();
    await testRouter.back('/');

    expect(screen.getByRole('radio', { name: 'En kısa süre' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Yalnızca direkt' })).toBeChecked();
    expect(screen.getByText(new RegExp(`${shortestDirect.length} uçuş bulundu`))).toBeOnTheScreen();
    // Nothing was fetched again: the pages loaded before the visit are still there.
    expect(server.listRequests).toHaveLength(requestsBeforeDetail);
    expect(server.detailRequests).toEqual([]);
  });
});
