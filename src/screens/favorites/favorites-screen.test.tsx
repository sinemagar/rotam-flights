import { fireEvent, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { favoritesStore } from '@/features/favorites/favorites-store';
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
    favorites: flights.map((flight, index) => ({ flight, savedAt: index })),
  });
}

describe('favorites', () => {
  beforeEach(() => {
    mockPush.mockClear();
    installFakeFlightsServer();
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
});
