/** Shared visual language for the product-facing screens. */
export const Design = {
  contentMaxWidth: 1220,
  pagePadding: 32,
  radius: {
    sm: 12,
    md: 16,
    lg: 22,
    xl: 28,
  },
  colors: {
    blue: "#2563EB",
    blueDark: "#1D4ED8",
    blueSoft: "#E8F0FE",
    teal: "#0F766E",
    tealSoft: "#E6FFFA",
    red: "#DC2626",
    redSoft: "#FEF2F2",
    slate: "#0F172A",
    muted: "#64748B",
  },
};

export const getSurfaceColors = (isDark: boolean) => ({
  page: isDark ? "#0B1220" : "#F7F9FC",
  surface: isDark ? "#111C2E" : "#FFFFFF",
  surfaceMuted: isDark ? "#162338" : "#F1F5F9",
  border: isDark ? "#22314A" : "#E2E8F0",
  heading: isDark ? "#F8FAFC" : "#0F172A",
  body: isDark ? "#CBD5E1" : "#475569",
  subdued: isDark ? "#94A3B8" : "#64748B",
});
