/**
 * CheapBytes Cyprus — "Mediterranean Sun & Soil Surplus" Design Tokens
 * Exact color palette, spacing, typography, radius, and shadow tokens preserved from the original project.
 */

export const Colors = {
  // Warm Mediterranean Surfaces
  surface: '#fdf9f2',
  surfaceDim: '#ded9d3',
  surfaceBright: '#fdf9f2',
  surfaceLowest: '#ffffff',
  surfaceLow: '#f7f3ec',
  surfaceContainer: '#f2ede7',
  surfaceHigh: '#ece8e1',
  surfaceHighest: '#e6e2db',

  // Text & Outlines
  onSurface: '#1c1c18',
  onSurfaceVariant: '#414843',
  outline: '#727973',
  outlineVariant: '#c1c8c1',

  // Primary: Cypriot Olive & Forest Green
  primary: '#426650',
  primaryHover: '#355441',
  onPrimary: '#ffffff',
  primaryContainer: '#84aa91',
  onPrimaryContainer: '#1b3f2b',
  primaryFixed: '#c4ecd0',
  primaryFixedDim: '#a8d0b5',
  onPrimaryFixed: '#002111',

  // Secondary: Baked Terracotta & Sunlit Amber
  secondary: '#9d4400',
  secondaryBright: '#cd5c08',
  secondaryHover: '#833800',
  onSecondary: '#ffffff',
  secondaryContainer: '#fe8032',
  onSecondaryContainer: '#632800',
  secondaryFixed: '#ffdbca',
  onSecondaryFixed: '#331100',

  // Tertiary: Warm Clay
  tertiary: '#8e4d2a',
  tertiaryContainer: '#dd8e65',
  tertiaryFixed: '#ffdbcb',
  onTertiaryFixed: '#341100',

  // Semantic
  error: '#ba1a1a',
  errorContainer: '#ffdad6',
  onErrorContainer: '#93000a',
  success: '#2d6a4f',
  successBg: '#e4f5ea',
  warning: '#b45309',
  warningBg: '#fef3c7',
  info: '#1d4ed8',
  infoBg: '#dbeafe',

  // Brand
  logoCream: '#f5eac0',
  white: '#ffffff',
  black: '#11110e',
  overlay: 'rgba(28, 28, 24, 0.52)',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999,
} as const;

export const Typography = {
  h1: { fontSize: 26, fontWeight: '800' as const, lineHeight: 32, letterSpacing: -0.4 },
  h2: { fontSize: 20, fontWeight: '800' as const, lineHeight: 26, letterSpacing: -0.3 },
  h3: { fontSize: 17, fontWeight: '700' as const, lineHeight: 22 },
  title: { fontSize: 15, fontWeight: '700' as const, lineHeight: 20 },
  body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  bodyMedium: { fontSize: 14, fontWeight: '600' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
  label: { fontSize: 11, fontWeight: '800' as const, lineHeight: 14, letterSpacing: 0.6 },
  tiny: { fontSize: 10, fontWeight: '700' as const, lineHeight: 13 },
} as const;

export const Shadows = {
  card: {
    shadowColor: '#64461e',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
  },
  lifted: {
    shadowColor: '#64461e',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 6,
  },
} as const;

export const CYPRUS_CITIES = [
  { key: 'All', label: 'All Cyprus', lat: 34.9167, lng: 33.4167 },
  { key: 'Nicosia', label: 'Nicosia (Lefkosia)', lat: 35.1725, lng: 33.3623 },
  { key: 'Limassol', label: 'Limassol (Lemesos)', lat: 34.6786, lng: 33.0413 },
  { key: 'Larnaca', label: 'Larnaca', lat: 34.9144, lng: 33.6352 },
  { key: 'Paphos', label: 'Paphos', lat: 34.7564, lng: 32.4112 },
] as const;

export const DEFAULT_PLATFORM_COMMISSION_PCT = 25;
export const DEFAULT_ECO_COURIER_FEE_EUR = 2.2;
