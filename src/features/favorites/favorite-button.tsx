import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text } from 'react-native';

import type { Flight } from '@/features/flights/flight';
import { colors, minTouchTarget, radius, spacing, typography } from '@/theme';

import { favoritesStore, useFavoritesHydrated, useIsFavorite } from './favorites-store';

type FavoriteButtonProps = {
  flight: Flight;
  /** `icon` for dense places like cards, `labeled` where there is room to spell the action out. */
  variant?: 'icon' | 'labeled';
};

/**
 * Saves or removes a flight. Every instance reads the shared favorites store, so the
 * list, the detail screen and the favorites screen always agree.
 */
export function FavoriteButton({ flight, variant = 'icon' }: FavoriteButtonProps) {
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
      style={({ pressed }) => [
        variant === 'icon' ? styles.iconButton : styles.labeledButton,
        pressed && styles.pressed,
      ]}
    >
      {/* Filled vs. outlined heart: the state is carried by the shape, not only by color. */}
      <Ionicons
        name={isFavorite ? 'heart' : 'heart-outline'}
        size={24}
        color={isFavorite ? colors.favorite : colors.textSecondary}
      />
      {variant === 'labeled' ? (
        <Text style={typography.bodyStrong}>
          {isFavorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  iconButton: {
    width: minTouchTarget,
    height: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labeledButton: {
    minHeight: minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.5,
  },
});
