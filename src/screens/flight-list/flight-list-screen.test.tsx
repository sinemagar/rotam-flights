import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { favoritesStore } from '@/features/favorites/favorites-store';
import { expectedFlights, installFakeFlightsServer } from '@/test-utils/fake-flights-server';
import { renderWithProviders } from '@/test-utils/render-with-providers';

import { FlightListScreen } from '.';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const cheapestFirst = expectedFlights({ sort: 'price', onlyDirect: false });

function reachEndOfList() {
  return fireEvent(screen.getByTestId('flight-list'), 'endReached');
}

describe('FlightListScreen', () => {
  let server: ReturnType<typeof installFakeFlightsServer>;

  beforeEach(() => {
    mockPush.mockClear();
    server = installFakeFlightsServer();
    favoritesStore.setState({ hydrated: true, favorites: [] });
  });

  it('shows a loading state first, then the first page and the total from the server', async () => {
    server.holdResponses();
    await renderWithProviders(<FlightListScreen />);

    expect(screen.getByLabelText('Uçuşlar yükleniyor')).toBeOnTheScreen();
    expect(screen.queryByText('Uçuş bulunamadı')).not.toBeOnTheScreen();

    server.releaseResponses();

    expect(await screen.findByText(cheapestFirst[0]!.flightNumber)).toBeOnTheScreen();
    expect(screen.getByText(/24 uçuş bulundu/)).toBeOnTheScreen();
    expect(screen.queryByLabelText('Uçuşlar yükleniyor')).not.toBeOnTheScreen();
    expect(server.listRequests).toEqual([{ page: 1, limit: 8, sort: 'price', onlyDirect: false }]);
  });

  it('opens the detail of the flight that was tapped', async () => {
    await renderWithProviders(<FlightListScreen />);
    const second = cheapestFirst[1]!;

    await fireEvent.press(await screen.findByText(second.flightNumber));

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/flight/[id]', params: { id: second.id } });
  });

  it('requests the next page once, even if the end is reached again while it loads', async () => {
    await renderWithProviders(<FlightListScreen />);
    await screen.findByText(cheapestFirst[0]!.flightNumber);

    server.holdResponses();
    await reachEndOfList();
    await reachEndOfList();

    // The in-flight page keeps the loaded flights on screen behind an inline indicator.
    expect(await screen.findByLabelText('Daha fazla uçuş yükleniyor')).toBeOnTheScreen();
    expect(screen.getByText(cheapestFirst[0]!.flightNumber)).toBeOnTheScreen();

    await reachEndOfList();

    server.releaseResponses();
    await waitFor(() =>
      expect(screen.queryByLabelText('Daha fazla uçuş yükleniyor')).not.toBeOnTheScreen(),
    );

    expect(server.listRequests.map((request) => request.page)).toEqual([1, 2]);
  });

  it('stops requesting pages once the server reports there are no more', async () => {
    await renderWithProviders(<FlightListScreen />);
    await screen.findByText(cheapestFirst[0]!.flightNumber);

    await reachEndOfList();
    await waitFor(() => expect(server.listRequests).toHaveLength(2));
    await reachEndOfList();
    expect(await screen.findByText('Tüm uçuşlar listelendi')).toBeOnTheScreen();

    await reachEndOfList();
    await reachEndOfList();

    expect(server.listRequests.map((request) => request.page)).toEqual([1, 2, 3]);
  });

  it('recovers from a failed first load with "Tekrar dene"', async () => {
    server.failNextListRequests(1);
    await renderWithProviders(<FlightListScreen />);

    expect(await screen.findByText('Uçuşlar yüklenemedi')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Uçuşlar yükleniyor')).not.toBeOnTheScreen();
    expect(screen.queryByText('Uçuş bulunamadı')).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));

    expect(await screen.findByText(cheapestFirst[0]!.flightNumber)).toBeOnTheScreen();
    expect(screen.queryByText('Uçuşlar yüklenemedi')).not.toBeOnTheScreen();
  });

  it('keeps loaded flights when a further page fails, and retries only that page', async () => {
    await renderWithProviders(<FlightListScreen />);
    await screen.findByText(cheapestFirst[0]!.flightNumber);

    server.failNextListRequests(1);
    await reachEndOfList();

    const retry = await screen.findByRole('button', { name: 'Tekrar dene' });
    expect(screen.getByText(cheapestFirst[0]!.flightNumber)).toBeOnTheScreen();

    // Reaching the end again must not retry behind the user's back.
    await reachEndOfList();
    expect(server.listRequests.map((request) => request.page)).toEqual([1, 2]);

    await fireEvent.press(retry);

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Tekrar dene' })).not.toBeOnTheScreen(),
    );
    expect(screen.getByText(cheapestFirst[0]!.flightNumber)).toBeOnTheScreen();
    expect(server.listRequests.map((request) => request.page)).toEqual([1, 2, 2]);
  });

  it('shows the empty message when the server returns no flights', async () => {
    server.setForceEmpty(true);
    await renderWithProviders(<FlightListScreen />);

    expect(await screen.findByText('Uçuş bulunamadı')).toBeOnTheScreen();
    expect(screen.queryByText('Uçuşlar yüklenemedi')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('flight-list')).not.toBeOnTheScreen();
  });
  describe('filter and sort', () => {
    const directCheapestFirst = expectedFlights({ sort: 'price', onlyDirect: true });
    const shortestFirst = expectedFlights({ sort: 'duration', onlyDirect: false });

    function toggleOnlyDirect(value: boolean) {
      return fireEvent(
        screen.getByRole('switch', { name: 'Yalnızca direkt' }),
        'valueChange',
        value,
      );
    }

    it('starts with cheapest first selected and the direct-only filter off', async () => {
      await renderWithProviders(<FlightListScreen />);
      await screen.findByText(cheapestFirst[0]!.flightNumber);

      expect(screen.getByRole('radio', { name: 'En düşük fiyat' })).toBeChecked();
      expect(screen.getByRole('radio', { name: 'En kısa süre' })).not.toBeChecked();
      expect(screen.getByRole('switch', { name: 'Yalnızca direkt' })).not.toBeChecked();
    });

    it('asks the server for direct flights from page 1 and replaces the previous results', async () => {
      await renderWithProviders(<FlightListScreen />);
      const connecting = cheapestFirst.find((flight) => flight.stops === 1)!;
      await screen.findByText(connecting.flightNumber);

      await toggleOnlyDirect(true);

      expect(await screen.findByText(directCheapestFirst[0]!.flightNumber)).toBeOnTheScreen();
      expect(screen.queryByText(connecting.flightNumber)).not.toBeOnTheScreen();
      expect(
        screen.getByText(new RegExp(`${directCheapestFirst.length} uçuş bulundu`)),
      ).toBeOnTheScreen();
      expect(screen.getByRole('switch', { name: 'Yalnızca direkt' })).toBeChecked();
      expect(server.listRequests.at(-1)).toEqual({
        page: 1,
        limit: 8,
        sort: 'price',
        onlyDirect: true,
      });
    });

    it('resets pagination to page 1 when the sort changes after more pages were loaded', async () => {
      await renderWithProviders(<FlightListScreen />);
      await screen.findByText(cheapestFirst[0]!.flightNumber);
      await reachEndOfList();
      await waitFor(() => expect(server.listRequests).toHaveLength(2));

      await fireEvent.press(screen.getByRole('radio', { name: 'En kısa süre' }));

      expect(await screen.findByText(shortestFirst[0]!.flightNumber)).toBeOnTheScreen();
      expect(screen.getByRole('radio', { name: 'En kısa süre' })).toBeChecked();
      expect(server.listRequests.map(({ page, sort }) => ({ page, sort }))).toEqual([
        { page: 1, sort: 'price' },
        { page: 2, sort: 'price' },
        { page: 1, sort: 'duration' },
      ]);
    });

    it('starts from page 1 again when returning to a combination seen before', async () => {
      await renderWithProviders(<FlightListScreen />);
      await screen.findByText(cheapestFirst[0]!.flightNumber);
      await reachEndOfList();
      await waitFor(() => expect(server.listRequests).toHaveLength(2));

      await toggleOnlyDirect(true);
      await screen.findByText(new RegExp(`${directCheapestFirst.length} uçuş bulundu`));
      await toggleOnlyDirect(false);
      await screen.findByText(/24 uçuş bulundu/);

      expect(server.listRequests.map(({ page, onlyDirect }) => ({ page, onlyDirect }))).toEqual([
        { page: 1, onlyDirect: false },
        { page: 2, onlyDirect: false },
        { page: 1, onlyDirect: true },
        { page: 1, onlyDirect: false },
      ]);
    });

    it('explains an empty filtered result and lets the user clear the filter', async () => {
      await renderWithProviders(<FlightListScreen />);
      await screen.findByText(cheapestFirst[0]!.flightNumber);

      server.setForceEmpty(true);
      await toggleOnlyDirect(true);

      expect(await screen.findByText('Bu filtreyle uçuş bulunamadı')).toBeOnTheScreen();
      expect(screen.queryByText('Uçuş bulunamadı')).not.toBeOnTheScreen();

      server.setForceEmpty(false);
      await fireEvent.press(screen.getByRole('button', { name: 'Filtreyi temizle' }));

      expect(await screen.findByText(cheapestFirst[0]!.flightNumber)).toBeOnTheScreen();
      expect(screen.getByRole('switch', { name: 'Yalnızca direkt' })).not.toBeChecked();
      expect(server.listRequests.at(-1)).toMatchObject({ page: 1, onlyDirect: false });
    });
    it('shows the latest selection even when an older response arrives last', async () => {
      const latest = expectedFlights({ sort: 'duration', onlyDirect: true });
      // On the first page of the stale direct-only-by-price result, but not of the latest one.
      const latestFirstPage = latest.slice(0, 8);
      const staleOnlyFlight = directCheapestFirst
        .slice(0, 8)
        .find((flight) => !latestFirstPage.some((other) => other.id === flight.id))!;
      server.holdResponses();
      await renderWithProviders(<FlightListScreen />);

      // Three requests are now pending: the default list, direct-only, direct-only by duration.
      await toggleOnlyDirect(true);
      await fireEvent.press(screen.getByRole('radio', { name: 'En kısa süre' }));
      await waitFor(() => expect(server.listRequests).toHaveLength(3));

      // The response for the latest selection is delivered first, the stale ones after it.
      server.releaseResponses('newest-first');

      expect(await screen.findByText(latest[0]!.flightNumber)).toBeOnTheScreen();
      // Give the stale responses every chance to overwrite the result.
      await new Promise<void>((resolve) => setTimeout(resolve, 50));

      expect(screen.getByText(new RegExp(`${latest.length} uçuş bulundu`))).toBeOnTheScreen();
      expect(screen.getByText(latest[0]!.flightNumber)).toBeOnTheScreen();
      expect(screen.queryByText(cheapestFirst[0]!.flightNumber)).not.toBeOnTheScreen();
      expect(screen.queryByText(staleOnlyFlight.flightNumber)).not.toBeOnTheScreen();
    });
  });
});
