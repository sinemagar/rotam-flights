import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { View } from 'react-native';

import { createFavoritesStore, favoritesStore } from '@/features/favorites/favorites-store';
import { formatPrice } from '@/utils/format-price';
import { toFlight } from '@/features/flights/flight';
import { FlightListScreen } from '@/screens/flight-list';
import { expectedFlights, installFakeFlightsServer } from '@/test-utils/fake-flights-server';
import { renderWithProviders } from '@/test-utils/render-with-providers';

import { FavoritesScreen } from '.';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const [first, second] = expectedFlights({ sort: 'price', onlyDirect: false }).map(toFlight) as [
  ReturnType<typeof toFlight>,
  ReturnType<typeof toFlight>,
];

const nameOf = (flight: typeof first) => `${flight.airline} ${flight.flightNumber}`;
const addLabel = (flight: typeof first) => `Favorilere ekle: ${nameOf(flight)}`;
const removeLabel = (flight: typeof first) => `Favorilerden çıkar: ${nameOf(flight)}`;

function givenFavorites(flights: (typeof first)[]) {
  favoritesStore.setState({
    hydrated: true,
    hydrationFailed: false,
    favorites: flights.map((flight, index) => ({ flight, savedAt: index })),
  });
}

describe('favorites', () => {
  let server: ReturnType<typeof installFakeFlightsServer>;

  beforeEach(() => {
    mockPush.mockClear();
    server = installFakeFlightsServer();
    givenFavorites([]);
  });

  it('shows the empty state when nothing is saved', async () => {
    await renderWithProviders(<FavoritesScreen />);

    expect(screen.getByText('Henüz favori uçuşun yok')).toBeOnTheScreen();
  });

  it('waits for saved favorites before deciding the list is empty', async () => {
    favoritesStore.setState({ hydrated: false, favorites: [] });
    await renderWithProviders(<FavoritesScreen />);

    expect(screen.getByLabelText('Favoriler yükleniyor')).toBeOnTheScreen();
    expect(screen.queryByText('Henüz favori uçuşun yok')).not.toBeOnTheScreen();
  });

  it('lists saved flights and opens the detail of the one that was tapped', async () => {
    givenFavorites([first, second]);
    await renderWithProviders(<FavoritesScreen />);

    expect(screen.getByText(/2 favori uçuş/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(second.flightNumber));

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/flight/[id]', params: { id: second.id } });
  });

  it('shows the empty state once the last favorite is removed', async () => {
    givenFavorites([first]);
    await renderWithProviders(<FavoritesScreen />);

    await fireEvent.press(screen.getByRole('button', { name: removeLabel(first) }));

    expect(screen.getByText('Henüz favori uçuşun yok')).toBeOnTheScreen();
    expect(screen.queryByText(first.flightNumber)).not.toBeOnTheScreen();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('saves from the list without opening the detail, and exposes the selected state', async () => {
    await renderWithProviders(<FlightListScreen />);
    const addButton = await screen.findByRole('button', { name: addLabel(first) });
    expect(addButton).not.toBeSelected();

    await fireEvent.press(addButton);

    expect(screen.getByRole('button', { name: removeLabel(first) })).toBeSelected();
    expect(mockPush).not.toHaveBeenCalled();
    expect(favoritesStore.getState().favorites.map((item) => item.flight.id)).toEqual([first.id]);
  });

  it('keeps the list and the favorites screen in sync immediately, in both directions', async () => {
    // Both tabs stay mounted in the app; rendering them side by side reproduces that.
    await renderWithProviders(
      <View>
        <View testID="list-tab">
          <FlightListScreen />
        </View>
        <View testID="favorites-tab">
          <FavoritesScreen />
        </View>
      </View>,
    );
    await fireEvent.press(await screen.findByRole('button', { name: addLabel(first) }));

    // Saved in the list → now present on the favorites screen as well.
    expect(screen.getAllByRole('button', { name: removeLabel(first) })).toHaveLength(2);
    expect(screen.getByText(/1 favori uçuş/)).toBeOnTheScreen();

    // Removed (from either copy) → both screens update.
    await fireEvent.press(screen.getAllByRole('button', { name: removeLabel(first) })[1]!);

    expect(screen.getByText('Henüz favori uçuşun yok')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: addLabel(first) })).not.toBeSelected();
  });

  describe('refreshing saved copies', () => {
    const stale = { ...first, priceMinor: first.priceMinor + 50_000 };

    it('replaces a stale saved price with the current one in a single ids request', async () => {
      givenFavorites([stale, second]);
      server.holdResponses();
      await renderWithProviders(<FavoritesScreen />);

      // The saved copy is shown immediately, before the refresh answers.
      expect(screen.getByText(formatPrice(stale.priceMinor, stale.currency))).toBeOnTheScreen();
      server.releaseResponses();

      expect(
        await screen.findByText(formatPrice(first.priceMinor, first.currency)),
      ).toBeOnTheScreen();
      expect(
        screen.queryByText(formatPrice(stale.priceMinor, stale.currency)),
      ).not.toBeOnTheScreen();
      expect(server.idsRequests).toEqual([[first.id, second.id]]);
      // Order and count are untouched by the refresh.
      expect(favoritesStore.getState().favorites.map((item) => item.flight.id)).toEqual([
        first.id,
        second.id,
      ]);
    });

    it('keeps showing the saved copies when the refresh fails', async () => {
      server.failNextIdsRequests(1);
      givenFavorites([stale]);
      await renderWithProviders(<FavoritesScreen />);

      await waitFor(() => expect(server.idsRequests).toHaveLength(1));

      expect(screen.getByText(formatPrice(stale.priceMinor, stale.currency))).toBeOnTheScreen();
      expect(screen.queryByText(/yüklenemedi/)).not.toBeOnTheScreen();
    });

    it('does not ask the server anything when there are no favorites', async () => {
      await renderWithProviders(<FavoritesScreen />);

      expect(screen.getByText('Henüz favori uçuşun yok')).toBeOnTheScreen();
      expect(server.idsRequests).toEqual([]);
    });
  });

  it('tells the user when saved favorites cannot be read, instead of showing an empty list', async () => {
    favoritesStore.setState({ hydrated: false, hydrationFailed: true, favorites: [] });
    await renderWithProviders(<FavoritesScreen />);

    expect(screen.getByText('Favoriler yüklenemedi')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tekrar dene' })).toBeOnTheScreen();
    expect(screen.queryByText('Henüz favori uçuşun yok')).not.toBeOnTheScreen();
  });

  it('recovers when reading storage works on a later attempt', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('disk error'));
    const store = createFavoritesStore();

    await store.getState().hydrate();
    expect(store.getState()).toMatchObject({ hydrated: false, hydrationFailed: true });

    await store.getState().hydrate();
    expect(store.getState()).toMatchObject({ hydrated: true, hydrationFailed: false });
    warn.mockRestore();
  });
});
