export const C = {
  brand: "#0f766e", brandDark: "#115e59", brandSoft: "#ccfbf1", brandTint: "#f0fdfa",
  accent: "#f59e0b", accentSoft: "#fef3c7",
  ink: "#1c1917", muted: "#57534e", line: "#e7e5e4", bg: "#fafaf9", card: "#ffffff",
  danger: "#b91c1c", dangerSoft: "#fee2e2", ok: "#15803d", okSoft: "#dcfce7",
};
export const rupees = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });

// Cross-platform card elevation (shadow on iOS/web, elevation on Android).
export const shadow = {
  shadowColor: "#1c1917", shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2,
} as const;

export const area = {
  shadowColor: "#1c1917", shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 4,
} as const;
