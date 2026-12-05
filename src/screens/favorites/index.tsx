import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { FlightCard } from '@/components/flight-card';
import { LoadingView, StateView } from '@/components/state-view';
import { FavoriteButton } from '@/features/favorites/favorite-button';
import {
  favoritesStore,
  useFavorites,
  useFavoritesHydrated,
  useFavoritesHydrationFailed,
} from '@/features/favorites/favorites-store';
import { useRefreshFavorites } from '@/features/favorites/use-refresh-favorites';
import type { Flight } from '@/features/flights/flight';
import { colors, spacing, typography } from '@/theme';

export function FavoritesScreen() {
  const router = useRouter();
  const favorites = useFavorites();
  const hydrated = useFavoritesHydrated();
  const hydrationFailed = useFavoritesHydrationFailed();
  useRefreshFavorites();

  const openDetail = (flight: Flight) => {
    router.push({ pathname: '/flight/[id]', params: { id: flight.id } });
  };

  if (hydrationFailed) {
    return (
      <View style={styles.screen}>
        <StateView
          icon="alert-circle-outline"
          title="Favoriler yüklenemedi"
          description="Kayıtlı favorilerin okunamadı. Kayıtların silinmedi; tekrar deneyebilirsin."
          action={{ title: 'Tekrar dene', onPress: () => void favoritesStore.getState().hydrate() }}
          announce
        />
      </View>
    );
  }

  if (!hydrated) {
    return (
      <View style={styles.screen}>
        <LoadingView label="Favoriler yükleniyor" />
      </View>
    );
  }

  if (favorites.length === 0) {
    return (
      <View style={styles.screen}>
        <StateView
          icon="heart-outline"
          title="Henüz favori uçuşun yok"
          description="Uçuşlar sekmesinde kalp simgesine dokunarak beğendiğin uçuşları buraya kaydedebilirsin."
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={favorites}
        keyExtractor={(favorite) => favorite.flight.id}
        renderItem={({ item }) => (
          <FlightCard
            flight={item.flight}
            onPress={openDetail}
            accessory={<FavoriteButton flight={item.flight} />}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <Text style={typography.caption} accessibilityRole="header">
            {favorites.length} favori uçuş · en son eklenen üstte
          </Text>
        }
      />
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
