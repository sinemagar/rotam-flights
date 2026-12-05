import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { createQueryClient } from '@/api/query-client';
import { favoritesStore } from '@/features/favorites/favorites-store';
import { colors } from '@/theme';

// Expo Router renders this export in place of any route below that throws while rendering.
export { AppErrorBoundary as ErrorBoundary } from '@/components/app-error-boundary';

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);

  useEffect(() => {
    // Read the saved favorites once at startup. Until this finishes the store
    // refuses to write, so the saved list cannot be overwritten by the empty one.
    void favoritesStore.getState().hydrate();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.accent,
          headerTitleStyle: { color: colors.textPrimary },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Detail lives above the tabs so both the list and favorites can open it. */}
        <Stack.Screen name="flight/[id]" options={{ title: 'Uçuş Detayı' }} />
      </Stack>
    </QueryClientProvider>
  );
}
