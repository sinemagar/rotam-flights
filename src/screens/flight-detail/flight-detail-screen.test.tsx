import { fireEvent, screen } from '@testing-library/react-native';

import { favoritesStore } from '@/features/favorites/favorites-store';
import { toFlight } from '@/features/flights/flight';
import { DEFAULT_FLIGHT_LIST_FILTERS } from '@/features/flights/flight-list-filters';
import { FlightListScreen } from '@/screens/flight-list';
import { expectedFlights, installFakeFlightsServer } from '@/test-utils/fake-flights-server';
import { renderWithProviders } from '@/test-utils/render-with-providers';

import { FlightDetailScreen } from '.';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

const allFlights = expectedFlights(DEFAULT_FLIGHT_LIST_FILTERS);
const dtoById = (id: string) => allFlights.find((flight) => flight.id === id)!;

describe('FlightDetailScreen', () => {
  let server: ReturnType<typeof installFakeFlightsServer>;

  beforeEach(() => {
    server = installFakeFlightsServer();
    favoritesStore.setState({ hydrated: true, favorites: [] });
  });

  it('shows departure and arrival dates along with the card information', async () => {
    const dto = dtoById('FL001');
    await renderWithProviders(<FlightDetailScreen flightId="FL001" />);

    expect(await screen.findByText(dto.airline)).toBeOnTheScreen();
    expect(screen.getByText(`Uçuş ${dto.flightNumber}`)).toBeOnTheScreen();
    expect(screen.getAllByText('15 Ekim 2026, Perşembe')).toHaveLength(2);
    expect(
      screen.getByText(new RegExp(`${dto.origin.code} · ${dto.origin.name}`)),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Fiyat, 1.899,00 TL')).toBeOnTheScreen();
    expect(screen.queryByText('Ertesi gün varış')).not.toBeOnTheScreen();
  });

  it('shows the arrival on the next day for an overnight flight', async () => {
    // FL024 departs 23:20 on 15 October and lands 00:45 on 16 October.
    await renderWithProviders(<FlightDetailScreen flightId="FL024" />);

    expect(await screen.findByText('15 Ekim 2026, Perşembe')).toBeOnTheScreen();
    expect(screen.getByText('16 Ekim 2026, Cuma')).toBeOnTheScreen();
    expect(screen.getByText('Ertesi gün varış')).toBeOnTheScreen();
  });

  it('says "Bagaj dahil değil" when the allowance is 0', async () => {
    expect(dtoById('FL004').baggageKg).toBe(0);
    await renderWithProviders(<FlightDetailScreen flightId="FL004" />);

    expect(await screen.findByLabelText('Bagaj, Bagaj dahil değil')).toBeOnTheScreen();
  });

  it('says "Bagaj bilgisi yok" when the allowance is null', async () => {
    expect(dtoById('FL006').baggageKg).toBeNull();
    await renderWithProviders(<FlightDetailScreen flightId="FL006" />);

    expect(await screen.findByLabelText('Bagaj, Bagaj bilgisi yok')).toBeOnTheScreen();
  });

  it('shows the allowance when baggage is included', async () => {
    const dto = allFlights.find((flight) => (flight.baggageKg ?? 0) > 0)!;
    await renderWithProviders(<FlightDetailScreen flightId={dto.id} />);

    expect(
      await screen.findByLabelText(`Bagaj, ${dto.baggageKg} kg bagaj dahil`),
    ).toBeOnTheScreen();
  });

  it('adds and removes the favorite from the detail screen', async () => {
    const dto = dtoById('FL001');
    const name = `${dto.airline} ${dto.flightNumber}`;
    await renderWithProviders(<FlightDetailScreen flightId="FL001" />);

    await fireEvent.press(await screen.findByRole('button', { name: `Favorilere ekle: ${name}` }));

    expect(screen.getByRole('button', { name: `Favorilerden çıkar: ${name}` })).toBeSelected();
    expect(screen.getByText('Favorilerden çıkar')).toBeOnTheScreen();
    expect(favoritesStore.getState().favorites.map((item) => item.flight.id)).toEqual(['FL001']);

    await fireEvent.press(screen.getByRole('button', { name: `Favorilerden çıkar: ${name}` }));

    expect(favoritesStore.getState().favorites).toEqual([]);
  });

  it('reuses a flight already loaded by the list instead of requesting it again', async () => {
    const listed = allFlights[0]!;
    const { queryClient } = await renderWithProviders(<FlightListScreen />);
    await screen.findByText(listed.flightNumber);

    await renderWithProviders(<FlightDetailScreen flightId={listed.id} />, { queryClient });

    expect(screen.getByText(`Uçuş ${listed.flightNumber}`)).toBeOnTheScreen();
    expect(server.detailRequests).toEqual([]);
  });

  it('recovers from a failed load with "Tekrar dene"', async () => {
    server.failNextDetailRequests(1);
    await renderWithProviders(<FlightDetailScreen flightId="FL001" />);

    expect(await screen.findByText('Uçuş yüklenemedi')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));

    expect(await screen.findByText(dtoById('FL001').airline)).toBeOnTheScreen();
    expect(screen.queryByText('Uçuş yüklenemedi')).not.toBeOnTheScreen();
  });

  it('explains an unknown flight without offering a pointless retry', async () => {
    await renderWithProviders(<FlightDetailScreen flightId="FL999" />);

    expect(await screen.findByText('Uçuş bulunamadı')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Tekrar dene' })).not.toBeOnTheScreen();
  });

  it('falls back to the copy saved with a favorite when the request fails', async () => {
    const saved = toFlight(dtoById('FL013'));
    favoritesStore.setState({ hydrated: true, favorites: [{ flight: saved, savedAt: 1 }] });
    server.failNextDetailRequests(1);

    await renderWithProviders(<FlightDetailScreen flightId="FL013" />);

    expect(screen.getByText(`Uçuş ${saved.flightNumber}`)).toBeOnTheScreen();
    // The failure must not replace the usable copy with an error screen.
    expect(await screen.findByText(saved.airline)).toBeOnTheScreen();
    expect(screen.queryByText('Uçuş yüklenemedi')).not.toBeOnTheScreen();
  });

  it('answers a malformed id from a deep link locally, without sending it to the server', async () => {
    await renderWithProviders(<FlightDetailScreen flightId="../../debug/reset?x=1" />);

    expect(screen.getByText('Uçuş bulunamadı')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Tekrar dene' })).not.toBeOnTheScreen();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});
