import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme';

type ScreenPlaceholderProps = {
  title: string;
  description: string;
};

/** Temporary body for screens that are wired into navigation but not built yet. */
export function ScreenPlaceholder({ title, description }: ScreenPlaceholderProps) {
  return (
    <View style={styles.container}>
      <Text style={typography.headline}>{title}</Text>
      <Text style={[typography.caption, styles.description]}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  description: {
    textAlign: 'center',
  },
});
