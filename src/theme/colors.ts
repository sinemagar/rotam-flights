/**
 * Fixed light palette. The case explicitly excludes a dark theme, so colors are
 * plain values instead of platform-adaptive ones.
 */
export const colors = {
  background: '#F4F6F9',
  surface: '#FFFFFF',
  border: '#E1E5EB',

  textPrimary: '#111827',
  textSecondary: '#5B6472',
  textOnAccent: '#FFFFFF',

  accent: '#1D5FD1',
  accentSoft: '#E8F0FD',

  favorite: '#D92D4A',
  danger: '#B42318',
} as const;
