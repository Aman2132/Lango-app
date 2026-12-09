export const COLORS = {
  bg: "#F7F5F0",
  surface: "#FFFFFF",
  surfaceMuted: "#EFECE6",
  navy: "#0F172A",
  primary: "#0D9488",
  primaryDark: "#0F766E",
  primarySoft: "#CCFBF1",
  accent: "#F97316",
  accentSoft: "#FFEDD5",
  indigo: "#4F46E5",
  indigoSoft: "#EEF2FF",
  ink: "#0F172A",
  inkMuted: "#475569",
  inkSoft: "#64748B",
  border: "#E5E0D8",
  success: "#16A34A",
  successSoft: "#DCFCE7",
  warning: "#D97706",
  warningSoft: "#FEF3C7",
  danger: "#DC2626",
  dangerSoft: "#FEE2E2",
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const RADII = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

export const SHADOWS = {
  card: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  floating: {
    shadowColor: "#0D9488",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 5,
  },
} as const;
