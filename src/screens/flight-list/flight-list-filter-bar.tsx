import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import type { FlightSort } from '@/api/flight.types';
import type { FlightListFilters } from '@/features/flights/flight-list-filters';
import { colors, minTouchTarget, radius, spacing, typography } from '@/theme';

const SORT_OPTIONS: { value: FlightSort; label: string }[] = [
  { value: 'price', label: 'En düşük fiyat' },
  { value: 'duration', label: 'En kısa süre' },
];

type FlightListFilterBarProps = {
  filters: FlightListFilters;
  onChange: (filters: FlightListFilters) => void;
};

/**
 * Sort and filter controls for the flight list. It only reports the user's choice;
 * the server applies it.
 */
export function FlightListFilterBar({ filters, onChange }: FlightListFilterBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.sortGroup} accessibilityRole="radiogroup" accessibilityLabel="Sıralama">
        {SORT_OPTIONS.map((option) => {
          const selected = filters.sort === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange({ ...filters, sort: option.value })}
              style={[styles.sortOption, selected && styles.sortOptionSelected]}
            >
              {/* The check mark carries the selection, so it does not rely on color alone. */}
              {selected ? <Ionicons name="checkmark" size={16} color={colors.accent} /> : null}
              <Text style={[typography.body, selected && styles.sortLabelSelected]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.directRow}>
        <Text style={typography.body}>Yalnızca direkt</Text>
        <Switch
          accessibilityLabel="Yalnızca direkt"
          value={filters.onlyDirect}
          onValueChange={(onlyDirect) => onChange({ ...filters, onlyDirect })}
          trackColor={{ true: colors.accent }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sortGroup: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sortOption: {
    flex: 1,
    minHeight: minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sortOptionSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  sortLabelSelected: {
    color: colors.accent,
    fontWeight: '600',
  },
  directRow: {
    minHeight: minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
