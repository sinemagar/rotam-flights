import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { FlightCard } from '@/components/flight-card';
import { LoadingView, StateView } from '@/components/state-view';
import { FavoriteButton } from '@/features/favorites/favorite-button';
import type { Flight } from '@/features/flights/flight';
import {
  DEFAULT_FLIGHT_LIST_FILTERS,
  type FlightListFilters,
} from '@/features/flights/flight-list-filters';
import { useFlightList } from '@/features/flights/use-flight-list';
import { colors, spacing, typography } from '@/theme';

import { FlightListFilterBar } from './flight-list-filter-bar';
import { FlightListFooter } from './flight-list-footer';

export function FlightListScreen() {
  const router = useRouter();
  // Lives in the screen: the list stays mounted under the detail screen, so the
  // selection survives navigating there and back without any persistence.
  const [filters, setFilters] = useState<FlightListFilters>(DEFAULT_FLIGHT_LIST_FILTERS);
  const list = useFlightList(filters);

  const openDetail = (flight: Flight) => {
    router.push({ pathname: '/flight/[id]', params: { id: flight.id } });
  };

  return (
    <View style={styles.screen}>
      <FlightListFilterBar filters={filters} onChange={setFilters} />

      {list.status === 'loading' ? <LoadingView label="Uçuşlar yükleniyor" /> : null}

      {list.status === 'error' ? (
        <StateView
          icon="cloud-offline-outline"
          title="Uçuşlar yüklenemedi"
          announce
          description={list.errorMessage}
          action={{ title: 'Tekrar dene', onPress: list.retry }}
        />
      ) : null}

      {list.status === 'empty' && filters.onlyDirect ? (
        <StateView
          icon="funnel-outline"
          title="Bu filtreyle uçuş bulunamadı"
          description="Yalnızca direkt uçuşlar gösteriliyor. Filtreyi kaldırarak tüm uçuşları görebilirsin."
          action={{
            title: 'Filtreyi temizle',
            onPress: () => setFilters({ ...filters, onlyDirect: false }),
          }}
        />
      ) : null}

      {list.status === 'empty' && !filters.onlyDirect ? (
        <StateView
          icon="airplane-outline"
          title="Uçuş bulunamadı"
          description="Bu rota için gösterilecek uçuş yok."
        />
      ) : null}

      {list.status === 'content' ? (
        <FlatList
          testID="flight-list"
          data={list.flights}
          keyExtractor={(flight) => flight.id}
          renderItem={({ item }) => (
            <FlightCard
              flight={item}
              onPress={openDetail}
              accessory={<FavoriteButton flight={item} />}
            />
          )}
          contentContainerStyle={styles.listContent}
          onEndReached={list.loadMore}
          onEndReachedThreshold={0.5}
          ListHeaderComponent={
            <Text style={typography.caption} accessibilityRole="header">
              İstanbul → Antalya · {list.total} uçuş bulundu
            </Text>
          }
          ListFooterComponent={
            <FlightListFooter
              status={list.footerStatus}
              errorMessage={list.errorMessage}
              onRetry={list.retry}
            />
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
});
