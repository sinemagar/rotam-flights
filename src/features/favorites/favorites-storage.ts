import AsyncStorage from '@react-native-async-storage/async-storage';

import { type Flight, isFlight } from '@/features/flights/flight';

/** A saved flight: the full flight as it was when saved, plus when it was saved. */
export type FavoriteFlight = {
  flight: Flight;
  savedAt: number;
};

/**
 * The version is part of the key. A future change to the stored shape reads from a
 * new key (and can migrate from this one) instead of misreading old data.
 */
export const FAVORITES_STORAGE_KEY = 'rotam/favorites/v1';

/**
 * Device storage is outside the app's control: it can hold data written by an older
 * version, or be edited on a rooted device or through a backup. Each entry is checked
 * in full, because a single malformed favorite would otherwise crash the favorites
 * screen on every launch.
 */
function isFavoriteFlight(value: unknown): value is FavoriteFlight {
  if (typeof value !== 'object' || value === null) return false;
  const { flight, savedAt } = value as Partial<FavoriteFlight>;
  return typeof savedAt === 'number' && Number.isFinite(savedAt) && isFlight(flight);
}

/**
 * Reads the saved favorites. Unreadable content (corrupted JSON) is treated as "nothing
 * saved" and entries that fail validation are dropped — neither can be recovered. A failing storage read, on
 * the other hand, is thrown so the caller does not mistake it for an empty list.
 */
export async function loadFavorites(): Promise<FavoriteFlight[]> {
  const raw = await AsyncStorage.getItem(FAVORITES_STORAGE_KEY);
  if (raw === null) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isFavoriteFlight) : [];
  } catch {
    return [];
  }
}

export async function saveFavorites(favorites: FavoriteFlight[]): Promise<void> {
  await AsyncStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
}
