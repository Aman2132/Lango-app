import type { ThemeMode } from "../types/lango.ts";

export interface ThemeColors {
  bg: string;
  bgElevated: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  glass: string;
  border: string;
  borderStrong: string;
  ink: string;
  inkMuted: string;
  inkSoft: string;
  onPrimary: string;
  navy: string;
  primary: string;
  primaryDark: string;
  primarySoft: string;
  primaryText: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  indigo: string;
  indigoSoft: string;
  indigoText: string;
  success: string;
  successSoft: string;
  successBorder: string;
  successText: string;
  warning: string;
  warningSoft: string;
  warningBorder: string;
  warningText: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  dangerText: string;
  heroGradient: readonly [string, string, string];
  userBubbleGradient: readonly [string, string];
}

export const DARK_COLORS: ThemeColors = {
  bg: "#060A14",
  bgElevated: "#0B1222",
  surface: "#10192D",
  surfaceElevated: "#16223B",
  surfaceMuted: "#1D2C4B",
  glass: "rgba(16, 25, 45, 0.88)",
  border: "rgba(148, 163, 184, 0.16)",
  borderStrong: "rgba(148, 163, 184, 0.28)",
  ink: "#F8FAFC",
  inkMuted: "#94A3B8",
  inkSoft: "#64748B",
  onPrimary: "#FFFFFF",
  navy: "#1E293B",
  primary: "#14B8A6",
  primaryDark: "#0D9488",
  primarySoft: "rgba(20, 184, 166, 0.16)",
  primaryText: "#5EEAD4",
  accent: "#FB923C",
  accentSoft: "rgba(251, 146, 60, 0.16)",
  accentText: "#FDBA74",
  indigo: "#818CF8",
  indigoSoft: "rgba(129, 140, 248, 0.16)",
  indigoText: "#A5B4FC",
  success: "#22C55E",
  successSoft: "rgba(34, 197, 94, 0.15)",
  successBorder: "rgba(34, 197, 94, 0.35)",
  successText: "#4ADE80",
  warning: "#F59E0B",
  warningSoft: "rgba(245, 158, 11, 0.15)",
  warningBorder: "rgba(245, 158, 11, 0.35)",
  warningText: "#FCD34D",
  danger: "#EF4444",
  dangerSoft: "rgba(239, 68, 68, 0.15)",
  dangerBorder: "rgba(239, 68, 68, 0.35)",
  dangerText: "#FCA5A5",
  heroGradient: ["#0D1B38", "#0F2942", "#092C32"] as const,
  userBubbleGradient: ["#0D9488", "#2563EB"] as const,
};

export const LIGHT_COLORS: ThemeColors = {
  bg: "#F4F6FA",
  bgElevated: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceElevated: "#F8FAFC",
  surfaceMuted: "#E9EEF5",
  glass: "rgba(255, 255, 255, 0.90)",
  border: "#E2E8F0",
  borderStrong: "#CBD5E1",
  ink: "#0F172A",
  inkMuted: "#475569",
  inkSoft: "#64748B",
  onPrimary: "#FFFFFF",
  navy: "#0F172A",
  primary: "#0D9488",
  primaryDark: "#0F766E",
  primarySoft: "#CCFBF1",
  primaryText: "#0F766E",
  accent: "#F97316",
  accentSoft: "#FFEDD5",
  accentText: "#C2410C",
  indigo: "#4F46E5",
  indigoSoft: "#EEF2FF",
  indigoText: "#4338CA",
  success: "#16A34A",
  successSoft: "#DCFCE7",
  successBorder: "#86EFAC",
  successText: "#15803D",
  warning: "#D97706",
  warningSoft: "#FEF3C7",
  warningBorder: "#FCD34D",
  warningText: "#B45309",
  danger: "#DC2626",
  dangerSoft: "#FEE2E2",
  dangerBorder: "#FCA5A5",
  dangerText: "#B91C1C",
  heroGradient: ["#0F172A", "#134E4A", "#0D9488"] as const,
  userBubbleGradient: ["#0D9488", "#2563EB"] as const,
};

export const COLORS: ThemeColors = DARK_COLORS;

export function getThemeColors(mode: ThemeMode): ThemeColors {
  return mode === "light" ? LIGHT_COLORS : DARK_COLORS;
}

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

export function getThemeShadows(mode: ThemeMode) {
  if (mode === "light") {
    return {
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
        shadowOpacity: 0.24,
        shadowRadius: 12,
        elevation: 6,
      },
    } as const;
  }

  return {
    card: {
      shadowColor: "#000000",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.35,
      shadowRadius: 14,
      elevation: 4,
    },
    floating: {
      shadowColor: "#14B8A6",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.38,
      shadowRadius: 18,
      elevation: 8,
    },
  } as const;
}

export const SHADOWS = getThemeShadows("dark");
