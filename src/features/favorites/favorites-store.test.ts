import AsyncStorage from '@react-native-async-storage/async-storage';

import { toFlight } from '@/features/flights/flight';
import { expectedFlights } from '@/test-utils/fake-flights-server';

import { FAVORITES_STORAGE_KEY, type FavoriteFlight } from './favorites-storage';
import { createFavoritesStore } from './favorites-store';

const [flightA, flightB] = expectedFlights({ sort: 'price', onlyDirect: false }).map(toFlight) as [
  ReturnType<typeof toFlight>,
  ReturnType<typeof toFlight>,
];

async function readStoredIds(): Promise<string[] | null> {
  const raw = await AsyncStorage.getItem(FAVORITES_STORAGE_KEY);
  return raw === null ? null : (JSON.parse(raw) as FavoriteFlight[]).map((item) => item.flight.id);
}

/** Lets queued storage writes finish. */
async function flushWrites() {
  await new Promise<void>((resolve) => setImmediate(() => resolve()));
}

/** A store as it exists right after the app starts and has read its saved favorites. */
async function startApp() {
  const store = createFavoritesStore();
  await store.getState().hydrate();
  return store;
}

function savedIds(store: ReturnType<typeof createFavoritesStore>) {
  return store.getState().favorites.map((favorite) => favorite.flight.id);
}

describe('favorites store', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it('adds a flight on the first toggle and removes it on the second', async () => {
    const store = await startApp();

    store.getState().toggle(flightA);
    expect(savedIds(store)).toEqual([flightA.id]);

    store.getState().toggle(flightA);
    expect(savedIds(store)).toEqual([]);
  });

  it('keeps the most recently saved flight first', async () => {
    const store = await startApp();

    store.getState().toggle(flightA);
    store.getState().toggle(flightB);

    expect(savedIds(store)).toEqual([flightB.id, flightA.id]);
  });

  it('restores favorites after the app is closed and opened again', async () => {
    const firstRun = await startApp();
    firstRun.getState().toggle(flightA);
    firstRun.getState().toggle(flightB);
    firstRun.getState().toggle(flightA);
    await flushWrites();

    // A new store instance has no memory of the previous run; only storage connects them.
    const secondRun = await startApp();

    expect(savedIds(secondRun)).toEqual([flightB.id]);
    expect(secondRun.getState().favorites[0]?.flight).toEqual(flightB);
  });

  it('does not write anything while starting up, so saved favorites are not wiped', async () => {
    const previousRun = await startApp();
    previousRun.getState().toggle(flightA);
    await flushWrites();
    jest.clearAllMocks();

    const store = createFavoritesStore();
    expect(store.getState().hydrated).toBe(false);
    expect(store.getState().favorites).toEqual([]);

    await store.getState().hydrate();
    await flushWrites();

    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(await readStoredIds()).toEqual([flightA.id]);
    expect(savedIds(store)).toEqual([flightA.id]);
  });

  it('ignores a toggle that arrives before the saved favorites are loaded', async () => {
    const previousRun = await startApp();
    previousRun.getState().toggle(flightA);
    await flushWrites();
    jest.clearAllMocks();

    const store = createFavoritesStore();
    store.getState().toggle(flightB);
    await flushWrites();

    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(await readStoredIds()).toEqual([flightA.id]);

    await store.getState().hydrate();
    expect(savedIds(store)).toEqual([flightA.id]);
  });

  it('reads storage only once even if hydrate is called again', async () => {
    const store = createFavoritesStore();

    await Promise.all([store.getState().hydrate(), store.getState().hydrate()]);

    expect(AsyncStorage.getItem).toHaveBeenCalledTimes(1);
  });

  it('starts empty instead of crashing when the stored value is corrupted', async () => {
    await AsyncStorage.setItem(FAVORITES_STORAGE_KEY, '{not json');

    const store = await startApp();

    expect(store.getState().hydrated).toBe(true);
    expect(savedIds(store)).toEqual([]);
  });

  it('stays un-hydrated and writes nothing when storage cannot be read', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('disk error'));

    const store = createFavoritesStore();
    await store.getState().hydrate();
    store.getState().toggle(flightA);
    await flushWrites();

    expect(store.getState().hydrated).toBe(false);
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('drops stored entries that are not complete flights and keeps the valid ones', async () => {
    const tampered = [
      { flight: flightA, savedAt: 2 },
      { flight: { id: flightB.id }, savedAt: 1 },
      { flight: { ...flightB, origin: null }, savedAt: 1 },
      { flight: { ...flightB, departureAt: 'not-a-date' }, savedAt: 1 },
      { flight: { ...flightB, id: '../../etc/passwd' }, savedAt: 1 },
      'garbage',
      null,
    ];
    await AsyncStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(tampered));

    const store = await startApp();

    expect(savedIds(store)).toEqual([flightA.id]);
  });
});
