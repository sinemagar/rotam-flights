import type { ErrorBoundaryProps } from 'expo-router';
import { View } from 'react-native';

import { colors } from '@/theme';

import { StateView } from './state-view';

/**
 * Last line of defence for an error thrown while rendering. Without it such an error
 * closes the app in a release build. The user gets a neutral message and a way to
 * continue; the error's own text is not shown, since it can describe internals.
 */
export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  if (__DEV__) {
    console.error(error);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StateView
        icon="alert-circle-outline"
        title="Beklenmeyen bir hata oluştu"
        description="Sorun bizden kaynaklanıyor. Tekrar deneyebilirsin."
        action={{ title: 'Tekrar dene', onPress: () => void retry() }}
        announce
      />
    </View>
  );
}
