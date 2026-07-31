/**
 * Theme system for Sacred Circles of the Soul.
 *
 * Every visual token (color, radius, ornament opacity…) lives in a ThemeConfig.
 * Themes are emitted as CSS variables on <html data-theme="…"> and consumed by
 * Tailwind v4 tokens in app/globals.css. Adding a theme = adding one object to
 * the `themes` record below — no component changes required.
 */

export interface ThemeColors {
  /** 60% — page base */
  background: string;
  /** Slightly deeper base for alternating sections */
  backgroundDeep: string;
  /** Card / panel surface */
  surface: string;
  /** Elevated surface (modals, drawers) */
  surfaceElevated: string;
  /** Primary text */
  ink: string;
  /** Secondary text */
  inkMuted: string;
  /** Faint text / placeholders */
  inkFaint: string;
  /** 30% — anchor color (deep indigo) */
  primary: string;
  /** Anchor color hover/active */
  primaryDeep: string;
  /** Text on primary */
  onPrimary: string;
  /** 10% — metallic accent (antique gold) */
  accent: string;
  /** Accent hover */
  accentDeep: string;
  /** Accent as small text (WCAG AA ≥ 4.5:1 on all backgrounds) */
  accentInk: string;
  /** Soft accent wash for backgrounds */
  accentSoft: string;
  /** Text on accent */
  onAccent: string;
  /** Supporting hue — lotus rose */
  rose: string;
  /** Supporting hue — peacock teal */
  teal: string;
  /** Hairlines and borders */
  border: string;
  /** Stronger border */
  borderStrong: string;
  /** Success / available */
  success: string;
  /** Danger / errors */
  danger: string;
}

export interface ThemeConfig {
  /** data-theme attribute value */
  id: string;
  label: string;
  /** "light" | "dark" — sets color-scheme for native UI */
  scheme: "light" | "dark";
  colors: ThemeColors;
  radius: {
    sm: string;
    md: string;
    lg: string;
    full: string;
  };
  /** Opacity of decorative mandala ornaments (0–1) */
  ornamentOpacity: number;
}

export const sacredLight: ThemeConfig = {
  id: "sacred-light",
  label: "Sacred Light",
  scheme: "light",
  colors: {
    background: "#f7f2e9",
    backgroundDeep: "#efe7d8",
    surface: "#fbf8f1",
    surfaceElevated: "#fffdf8",
    ink: "#1e1b2e",
    inkMuted: "#54506b",
    inkFaint: "#67637d",
    primary: "#2b2350",
    primaryDeep: "#201a3e",
    onPrimary: "#f7f2e9",
    accent: "#c5a24d",
    // Deep gold tuned for small text: ≥4.5:1 on every surface (WCAG AA).
    accentDeep: "#7d6425",
    accentInk: "#7d6425",
    accentSoft: "#f0e6cd",
    onAccent: "#241d0c",
    rose: "#c97b8b",
    teal: "#1f6f6b",
    border: "#e2d8c3",
    borderStrong: "#c9bda1",
    success: "#3d7a4f",
    danger: "#a8433d",
  },
  radius: {
    sm: "0.375rem",
    md: "0.75rem",
    lg: "1.25rem",
    full: "9999px",
  },
  ornamentOpacity: 0.55,
};

/** Example of extensibility: a dusk variant. Not linked anywhere by default. */
export const sacredDusk: ThemeConfig = {
  ...sacredLight,
  id: "sacred-dusk",
  label: "Sacred Dusk",
  scheme: "dark",
  colors: {
    ...sacredLight.colors,
    background: "#171429",
    backgroundDeep: "#110f20",
    surface: "#1e1a33",
    surfaceElevated: "#262041",
    ink: "#f1ecdf",
    inkMuted: "#b7b1c9",
    inkFaint: "#7d7896",
    primary: "#d9c58a",
    primaryDeep: "#e8d7a5",
    onPrimary: "#171429",
    accent: "#c5a24d",
    accentDeep: "#d9bc6d",
    accentInk: "#d9bc6d",
    accentSoft: "#2c2547",
    onAccent: "#171429",
    border: "#332c55",
    borderStrong: "#4a4174",
  },
  ornamentOpacity: 0.35,
};

export const themes: Record<string, ThemeConfig> = {
  [sacredLight.id]: sacredLight,
  [sacredDusk.id]: sacredDusk,
};

export const defaultTheme = sacredLight;

/** kebab-case helper for variable names */
const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** Render one theme's tokens as a CSS declaration block body. */
function themeDeclarations(theme: ThemeConfig): string {
  const lines: string[] = [`color-scheme: ${theme.scheme};`];
  for (const [key, value] of Object.entries(theme.colors)) {
    lines.push(`--th-${kebab(key)}: ${value};`);
  }
  for (const [key, value] of Object.entries(theme.radius)) {
    lines.push(`--th-radius-${key}: ${value};`);
  }
  lines.push(`--th-ornament-opacity: ${theme.ornamentOpacity};`);
  return lines.join("\n  ");
}

/**
 * Full CSS for all registered themes. Injected once in the root layout.
 * The default theme also applies to :root so tokens exist before hydration.
 */
export function themesCss(): string {
  const blocks = Object.values(themes).map(
    (t) => `[data-theme="${t.id}"] {\n  ${themeDeclarations(t)}\n}`,
  );
  return `:root {\n  ${themeDeclarations(defaultTheme)}\n}\n${blocks.join("\n")}`;
}
