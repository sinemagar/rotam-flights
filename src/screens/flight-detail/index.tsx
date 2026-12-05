import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { LoadingView, StateView } from '@/components/state-view';
import { FavoriteButton } from '@/features/favorites/favorite-button';
import { useFavoriteFlight } from '@/features/favorites/favorites-store';
import { getBaggageLabel, getStopsLabel } from '@/features/flights/flight-labels';
import { useFlight } from '@/features/flights/use-flight';
import { colors, radius, spacing, typography } from '@/theme';
import { formatDuration } from '@/utils/format-duration';
import { formatPrice } from '@/utils/format-price';

import { DetailRow } from './detail-row';
import { FlightEndpoint } from './flight-endpoint';

type FlightDetailScreenProps = {
  flightId: string;
};

export function FlightDetailScreen({ flightId }: FlightDetailScreenProps) {
  const detail = useFlight(flightId);
  const savedFlight = useFavoriteFlight(flightId);

  // Fresh data wins. The copy stored with a favorite fills in while the request is
  // in flight, and keeps the screen usable if the request fails.
  const flight = detail.flight ?? savedFlight;

  if (!flight) {
    if (detail.isLoading) {
      return <LoadingView label="Uçuş yükleniyor" />;
    }
    return (
      <StateView
        icon={detail.isNotFound ? 'help-circle-outline' : 'cloud-offline-outline'}
        title={detail.isNotFound ? 'Uçuş bulunamadı' : 'Uçuş yüklenemedi'}
        description={
          detail.isNotFound
            ? 'Bu uçuş artık mevcut değil ya da bağlantı hatalı.'
            : detail.errorMessage
        }
        announce
        action={detail.isNotFound ? undefined : { title: 'Tekrar dene', onPress: detail.retry }}
      />
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={styles.section}>
        <Text style={typography.title} accessibilityRole="header">
          {flight.airline}
        </Text>
        <Text style={typography.caption}>Uçuş {flight.flightNumber}</Text>
      </View>

      <View style={styles.section}>
        <FlightEndpoint title="Kalkış" airport={flight.origin} at={flight.departureAt} />
        <View style={styles.divider} />
        <FlightEndpoint
          title="Varış"
          airport={flight.destination}
          at={flight.arrivalAt}
          note={flight.arrivalDayOffset > 0 ? 'Ertesi gün varış' : undefined}
        />
      </View>

      <View style={styles.section}>
        <DetailRow label="Toplam süre" value={formatDuration(flight.durationMinutes)} />
        <DetailRow label="Aktarma" value={getStopsLabel(flight)} />
        <DetailRow label="Bagaj" value={getBaggageLabel(flight.baggage)} />
        <View style={styles.divider} />
        <DetailRow label="Fiyat" value={formatPrice(flight.priceMinor, flight.currency)} />
      </View>

      <FavoriteButton flight={flight} variant="labeled" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  section: {
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
});
