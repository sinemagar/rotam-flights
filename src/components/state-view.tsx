import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme';

import { Button } from './button';

type StateViewProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  description?: string;
  action?: { title: string; onPress: () => void };
  /** Announce the message to screen readers as soon as it appears. Use for errors. */
  announce?: boolean;
};

/** Full-area message for the empty and error states of a screen, with an optional action. */
export function StateView({ icon, title, description, action, announce }: StateViewProps) {
  return (
    <View style={styles.container}>
      {/* Decorative: the title already says what the icon shows. */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Ionicons name={icon} size={40} color={colors.textSecondary} />
      </View>
      <Text
        style={[typography.headline, styles.text]}
        accessibilityRole={announce ? 'alert' : 'header'}
      >
        {title}
      </Text>
      {description ? <Text style={[typography.caption, styles.text]}>{description}</Text> : null}
      {action ? (
        <Button title={action.title} onPress={action.onPress} style={styles.action} />
      ) : null}
    </View>
  );
}

/** Full-area spinner for the first load of a screen. */
export function LoadingView({ label }: { label: string }) {
  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <ActivityIndicator size="large" color={colors.accent} />
      <Text style={typography.caption}>{label}</Text>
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
  },
  text: {
    textAlign: 'center',
  },
  action: {
    marginTop: spacing.md,
  },
});
