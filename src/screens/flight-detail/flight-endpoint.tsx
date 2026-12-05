import { StyleSheet, Text, View } from 'react-native';

import type { Airport } from '@/api/flight.types';
import { spacing, typography } from '@/theme';
import { formatDate, formatTime } from '@/utils/istanbul-time';

type FlightEndpointProps = {
  title: 'Kalkış' | 'Varış';
  airport: Airport;
  /** ISO 8601 instant; shown in Istanbul time. */
  at: string;
  /** Extra line under the date, e.g. to point out a next-day arrival. */
  note?: string;
};

/** One end of the journey: when, and at which airport. */
export function FlightEndpoint({ title, airport, at, note }: FlightEndpointProps) {
  return (
    <View style={styles.container}>
      <Text style={typography.caption}>{title}</Text>
      <Text style={typography.title}>{formatTime(at)}</Text>
      <Text style={typography.body}>{formatDate(at)}</Text>
      {note ? <Text style={typography.bodyStrong}>{note}</Text> : null}
      <Text style={typography.caption}>
        {airport.code} · {airport.name}, {airport.city}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
});
