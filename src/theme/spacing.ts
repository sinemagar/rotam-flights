/** 4-point spacing scale. Steps are named by size, not by use. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  full: 9999,
} as const;

/** Minimum touch target recommended by both Apple HIG and Material guidelines. */
export const minTouchTarget = 44;
