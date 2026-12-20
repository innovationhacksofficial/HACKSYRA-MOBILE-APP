/**
 * HACKSYRA exact design system tokens — mirrored 1:1 from:
 * - tailwind.config.js
 * - src/app/globals.css
 * - src/components/ui/*
 */

export const COLORS = {
  // Brand & Hero Blues
  brand: "#1565D8",
  brandHover: "#0F52B0",
  brandDeep: "#0936C4",
  brandDark: "#0B3E86",
  brand50: "#EEF4FF",
  brand100: "#DCE9FF",
  brand200: "#B3D1FF",
  brand300: "#80B3FF",
  brand400: "#4D94FF",
  electric: "#0047FF",
  electricMid: "#0066FF",
  cyan: "#00CFFF",
  aqua: "#0284C7",
  aqua400: "#0EA5E9",
  aqua50: "#F0F9FF",
  aqua100: "#E0F2FE",
  aqua300: "#7DD3FC",
  aqua800: "#075985",
  cyan500: "#06B6D4",

  // Auth diagonal panel
  authPanelStart: "#0A3A8F",
  authPanelMid: "#1252B3",
  authPanelEnd: "#1A7BE8",

  // Hero navy gradient
  heroNavy: "#0A2540",
  heroBlue: "#0F3C70",

  // Neutrals & Surfaces
  white: "#FFFFFF",
  bgPublic: "#FFFFFF",
  bgApp: "#F8FAFC",
  surface: "#FFFFFF",
  surface2: "#F8FAFC",
  surface3: "#F1F5F9",
  heading: "#0A1A3A",
  ink: "#050B2C",
  text: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#64748B",
  textSubtle: "#94A3B8",
  slate700: "#334155",
  slate800: "#1E293B",
  slate900: "#0F172A",
  border: "#E2E8F0",
  borderHover: "#CBD5E1",
  borderSoft: "#DCE9FF",
  cardBorder: "rgba(21, 101, 216, 0.45)",
  cardBorderStrong: "#1565D8",
  backdrop: "rgba(15, 23, 42, 0.55)",

  // Semantic colors
  amber: "#D97706",
  amberBg: "#FFFBEB",
  amberText: "#78350F",
  amberBorder: "#FBBF24",
  emerald: "#10B981",
  emeraldBg: "#ECFDF5",
  emeraldText: "#065F46",
  emeraldBorder: "#10B981",
  red: "#DC2626",
  rose: "#E11D48",
  redLight: "#EF4444",
  redBg: "#FEF2F2",
  redText: "#B91C1C",
  redBorder: "#F87171",
  indigo: "#4F46E5",
  indigoBg: "#EEF2FF",
  violetBg: "#EEF4FF",
  creamBg: "#FDF6D8",
  whatsapp: "#25D366",
  whatsappDark: "#075E54",
} as const;

export const GRADIENTS = {
  primary: ["#0936C4", "#1565D8", "#0EA5E9"] as const,
  secondary: ["#FFFFFF", "#F9FBFF", "#EEF4FF"] as const,
  aqua: ["#0284C7", "#0EA5E9", "#06B6D4"] as const,
  danger: ["#DC2626", "#E11D48", "#EF4444"] as const,
  hero: ["#FFFFFF", "#F7FAFF", "#EEF5FF"] as const,
  directoryHero: ["#0A2540", "#0F3C70", "#1565D8"] as const,
  authPanel: ["#0A3A8F", "#1252B3", "#1A7BE8"] as const,
  ctaDark: ["#1565D8", "#0B3E86"] as const,
  tabsBg: ["#EEF4FF", "#FFFFFF", "#E0F2FE"] as const,
  tabCenter: ["#1565D8", "#0284C7"] as const,
  whatsapp: ["#25D366", "#128C7E", "#075E54"] as const,
  promoCard: ["#EEF4FF", "#FFFFFF"] as const,
} as const;

export const FONTS = {
  display: "Poppins_700Bold",
  displayExtra: "Poppins_800ExtraBold",
  displaySemi: "Poppins_600SemiBold",
  displayRegular: "Poppins_400Regular",
  body: "PlusJakartaSans_400Regular",
  bodyMedium: "PlusJakartaSans_500Medium",
  bodySemi: "PlusJakartaSans_600SemiBold",
  bodyBold: "PlusJakartaSans_700Bold",
  stats: "SpaceGrotesk_700Bold",
  statsMedium: "SpaceGrotesk_500Medium",
  mono: "JetBrainsMono_500Medium",
  monoBold: "JetBrainsMono_700Bold",
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  input: 24,
  sheet: 24,
  card: 28,
  cta: 36,
  pill: 999,
} as const;

export const SHADOWS = {
  xs: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  card: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  brand: {
    shadowColor: "#1565D8",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
  },
  barTop: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 10,
  },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pageX: 16,
  tabBarHeight: 64,
  workspaceTabBarHeight: 62,
} as const;

export const BADGE_TONES = {
  violet: { bg: "#EEF4FF", text: "#1565D8", border: "rgba(21,101,216,0.6)" },
  aqua: { bg: "#F0F9FF", text: "#075985", border: "#38BDF8" },
  amber: { bg: "#FFFBEB", text: "#78350F", border: "#FBBF24" },
  blue: { bg: "#EFF6FF", text: "#1565D8", border: "rgba(21,101,216,0.7)" },
  red: { bg: "#FEF2F2", text: "#B91C1C", border: "#F87171" },
  green: { bg: "#ECFDF5", text: "#065F46", border: "#10B981" },
  gray: { bg: "#F1F5F9", text: "#1E293B", border: "#94A3B8" },
} as const;

export type BadgeTone = keyof typeof BADGE_TONES;

export const AVATAR_GRADIENTS: readonly [string, string][] = [
  ["#1565D8", "#0EA5E9"],
  ["#0F52B0", "#0284C7"],
  ["#2563EB", "#4F46E5"],
  ["#0284C7", "#06B6D4"],
  ["#0D9488", "#10B981"],
  ["#4F46E5", "#7C3AED"],
];
