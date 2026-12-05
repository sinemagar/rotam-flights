import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet } from 'react-native';

import type { Flight } from '@/features/flights/flight';
import { colors, minTouchTarget } from '@/theme';

import { favoritesStore, useFavoritesHydrated, useIsFavorite } from './favorites-store';

type FavoriteButtonProps = {
  flight: Flight;
};

/**
 * Saves or removes a flight. Every instance reads the shared favorites store, so the
 * list, the detail screen and the favorites screen always agree.
 */
export function FavoriteButton({ flight }: FavoriteButtonProps) {
  const isFavorite = useIsFavorite(flight.id);
  const hydrated = useFavoritesHydrated();

  const flightName = `${flight.airline} ${flight.flightNumber}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        isFavorite ? `Favorilerden çıkar: ${flightName}` : `Favorilere ekle: ${flightName}`
      }
      accessibilityState={{ selected: isFavorite, disabled: !hydrated }}
      disabled={!hydrated}
      onPress={() => favoritesStore.getState().toggle(flight)}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      {/* Filled vs. outlined heart: the state is carried by the shape, not only by color. */}
      <Ionicons
        name={isFavorite ? 'heart' : 'heart-outline'}
        size={24}
        color={isFavorite ? colors.favorite : colors.textSecondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: minTouchTarget,
    height: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.5,
  },
});
