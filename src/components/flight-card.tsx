import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Flight } from '@/features/flights/flight';
import { getStopsLabel } from '@/features/flights/flight-labels';
import { colors, radius, spacing, typography } from '@/theme';
import { formatDuration } from '@/utils/format-duration';
import { formatPrice } from '@/utils/format-price';
import { formatTime } from '@/utils/istanbul-time';

type FlightCardProps = {
  flight: Flight;
  onPress: (flight: Flight) => void;
  /**
   * Secondary control shown in the top-right corner (the favorite button).
   * It is rendered as a sibling of the pressable area, not inside it, so tapping
   * it cannot open the detail screen and screen readers can reach it separately.
   */
  accessory?: ReactNode;
};

function getArrivalTimeLabel(flight: Flight): string {
  const time = formatTime(flight.arrivalAt);
  return flight.arrivalDayOffset > 0 ? `${time} (+${flight.arrivalDayOffset})` : time;
}

function getAccessibilityLabel(flight: Flight): string {
  const nextDay = flight.arrivalDayOffset > 0 ? ' ertesi gün' : '';
  return [
    `${flight.airline} ${flight.flightNumber}`,
    `${flight.origin.code} kalkış ${formatTime(flight.departureAt)}`,
    `${flight.destination.code} varış${nextDay} ${formatTime(flight.arrivalAt)}`,
    formatDuration(flight.durationMinutes),
    getStopsLabel(flight),
    formatPrice(flight.priceMinor, flight.currency),
  ].join(', ');
}

export function FlightCard({ flight, onPress, accessory }: FlightCardProps) {
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={getAccessibilityLabel(flight)}
        accessibilityHint="Uçuş detayını açar"
        onPress={() => onPress(flight)}
        style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
      >
        <View style={[styles.header, accessory ? styles.headerWithAccessory : null]}>
          <Text style={typography.bodyStrong} numberOfLines={1}>
            {flight.airline}
          </Text>
          <Text style={typography.caption}>{flight.flightNumber}</Text>
        </View>

        <View style={styles.route}>
          <View style={styles.endpoint}>
            <Text style={typography.title}>{formatTime(flight.departureAt)}</Text>
            <Text style={typography.caption}>{flight.origin.code}</Text>
          </View>

          <View style={styles.journey}>
            <Text style={typography.caption}>{formatDuration(flight.durationMinutes)}</Text>
            <View style={styles.journeyLine} />
            <Text style={[typography.caption, flight.isDirect && styles.direct]}>
              {getStopsLabel(flight)}
            </Text>
          </View>

          <View style={[styles.endpoint, styles.endpointEnd]}>
            <Text style={typography.title}>{getArrivalTimeLabel(flight)}</Text>
            <Text style={typography.caption}>{flight.destination.code}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[typography.headline, styles.price]}>
            {formatPrice(flight.priceMinor, flight.currency)}
          </Text>
        </View>
      </Pressable>

      {accessory ? <View style={styles.accessory}>{accessory}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressable: {
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: radius.md,
  },
  pressed: {
    backgroundColor: colors.accentSoft,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  headerWithAccessory: {
    // Leaves room for the accessory that overlays the top-right corner.
    paddingRight: spacing.xxl + spacing.sm,
  },
  route: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  endpoint: {
    gap: spacing.xs,
  },
  endpointEnd: {
    alignItems: 'flex-end',
  },
  journey: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  journeyLine: {
    alignSelf: 'stretch',
    height: 1,
    backgroundColor: colors.border,
  },
  direct: {
    color: colors.accent,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'flex-end',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  price: {
    color: colors.accent,
  },
  accessory: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
  },
});
