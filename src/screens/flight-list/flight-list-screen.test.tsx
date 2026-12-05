import { fireEvent, screen, waitFor } from '@testing-library/react-native';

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
});
