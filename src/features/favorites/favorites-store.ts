import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import type { Flight } from '@/features/flights/flight';

import { type FavoriteFlight, loadFavorites, saveFavorites } from './favorites-storage';

type FavoritesState = {
  /** Saved flights, most recently saved first. */
  favorites: FavoriteFlight[];
  /**
   * False until the saved favorites have been read from storage. While false the
   * in-memory list is not the truth yet, so it is never written back.
   */
  hydrated: boolean;
  /** True when reading storage failed. The user can retry; nothing is written meanwhile. */
  hydrationFailed: boolean;
  /** Loads the saved favorites. Called once when the app starts, and again on retry. */
  hydrate: () => Promise<void>;
  /**
   * Replaces the saved copy of each given flight with its current data, keeping the
   * order and the time it was saved. Flights that are not favorites are ignored.
   */
  refresh: (flights: Flight[]) => void;
  /** Adds the flight if it is not saved, removes it if it is. */
  toggle: (flight: Flight) => void;
};

export function createFavoritesStore() {
  let hydration: Promise<void> | undefined;
  // Writes run one after another, so a slow earlier write can never land after a later one.
  let lastWrite: Promise<void> = Promise.resolve();

  function persist(favorites: FavoriteFlight[]) {
    lastWrite = lastWrite
      .then(() => saveFavorites(favorites))
      .catch((error: unknown) => {
        console.warn('Favoriler kaydedilemedi', error);
      });
  }

  return createStore<FavoritesState>()((set, get) => ({
    favorites: [],
    hydrated: false,

    hydrationFailed: false,

    hydrate: () => {
      if (!hydration) {
        set({ hydrationFailed: false });
        hydration = loadFavorites()
          .then((favorites) => set({ favorites, hydrated: true }))
          .catch((error: unknown) => {
            // Stay un-hydrated: writing now could overwrite favorites we failed to read.
            hydration = undefined;
            set({ hydrationFailed: true });
            console.warn('Favoriler yüklenemedi', error);
          });
      }
      return hydration;
    },

    refresh: (flights) => {
      const { favorites, hydrated } = get();
      if (!hydrated) return;

      const current = new Map(flights.map((flight) => [flight.id, flight]));
      let changed = false;
      const next = favorites.map((favorite) => {
        const fresh = current.get(favorite.flight.id);
        if (!fresh || JSON.stringify(fresh) === JSON.stringify(favorite.flight)) return favorite;
        changed = true;
        return { ...favorite, flight: fresh };
      });

      if (changed) {
        set({ favorites: next });
        persist(next);
      }
    },

    toggle: (flight) => {
      const { favorites, hydrated } = get();
      // Before hydration the list is still the empty initial state. Saving it would
      // replace the user's stored favorites with whatever was toggled in that moment.
      if (!hydrated) return;

      const isSaved = favorites.some((favorite) => favorite.flight.id === flight.id);
      const next = isSaved
        ? favorites.filter((favorite) => favorite.flight.id !== flight.id)
        : [{ flight, savedAt: Date.now() }, ...favorites];

      set({ favorites: next });
      persist(next);
    },
  }));
}

/** The app's favorites. One instance, so every screen reads and updates the same list. */
export const favoritesStore = createFavoritesStore();

export function useFavorites(): FavoriteFlight[] {
  return useStore(favoritesStore, (state) => state.favorites);
}

export function useFavoritesHydrated(): boolean {
  return useStore(favoritesStore, (state) => state.hydrated);
}

export function useFavoritesHydrationFailed(): boolean {
  return useStore(favoritesStore, (state) => state.hydrationFailed);
}

export function useHasFavorites(): boolean {
  return useStore(favoritesStore, (state) => state.favorites.length > 0);
}

export function useIsFavorite(flightId: string): boolean {
  return useStore(favoritesStore, (state) =>
    state.favorites.some((favorite) => favorite.flight.id === flightId),
  );
}

/** The flight as it was saved, if it is a favorite. */
export function useFavoriteFlight(flightId: string): Flight | undefined {
  return useStore(
    favoritesStore,
    (state) => state.favorites.find((favorite) => favorite.flight.id === flightId)?.flight,
  );
}
