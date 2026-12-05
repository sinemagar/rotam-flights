import type { TextStyle } from 'react-native';

import { colors } from './colors';

/** Named text styles, so screens never deal with raw font sizes. */
export const typography = {
  title: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  headline: { fontSize: 17, fontWeight: '600', color: colors.textPrimary },
  body: { fontSize: 15, fontWeight: '400', color: colors.textPrimary },
  bodyStrong: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  caption: { fontSize: 13, fontWeight: '400', color: colors.textSecondary },
} as const satisfies Record<string, TextStyle>;
