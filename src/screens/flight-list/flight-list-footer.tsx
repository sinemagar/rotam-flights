import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import type { FlightListFooterStatus } from '@/features/flights/flight-list-state';
import { colors, spacing, typography } from '@/theme';

type FlightListFooterProps = {
  status: FlightListFooterStatus;
  errorMessage: string | undefined;
  onRetry: () => void;
};

/**
 * Sits under the loaded flights. Progress and errors for further pages are shown
 * here, inline, so the flights already on screen stay visible and usable.
 */
export function FlightListFooter({ status, errorMessage, onRetry }: FlightListFooterProps) {
  if (status === 'loading-more') {
    return (
      <View
        style={styles.container}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Daha fazla uçuş yükleniyor"
      >
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (status === 'load-more-error') {
    return (
      <View style={styles.container}>
        <Text style={[typography.caption, styles.text]} accessibilityRole="alert">
          {errorMessage}
        </Text>
        <Button title="Tekrar dene" variant="secondary" onPress={onRetry} />
      </View>
    );
  }

  if (status === 'end') {
    return (
      <View style={styles.container}>
        <Text style={[typography.caption, styles.text]}>Tüm uçuşlar listelendi</Text>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  text: {
    textAlign: 'center',
  },
});
