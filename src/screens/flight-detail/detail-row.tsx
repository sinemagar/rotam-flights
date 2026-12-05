import { StyleSheet, Text, View } from 'react-native';

import { spacing, typography } from '@/theme';

type DetailRowProps = {
  label: string;
  value: string;
};

/** A label/value line. Read as one sentence by screen readers ("Bagaj, Bagaj dahil değil"). */
export function DetailRow({ label, value }: DetailRowProps) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}, ${value}`}>
      <Text style={typography.caption}>{label}</Text>
      <Text style={[typography.bodyStrong, styles.value]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  value: {
    flexShrink: 1,
    textAlign: 'right',
  },
});
