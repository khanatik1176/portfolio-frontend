import type { CSSProperties } from "react";
import type { Json } from "./types";

export interface Colors {
  primary: string;
  accent: string;
  background: string;
}

export interface Palette extends Colors {
  name: string;
}

export const COLOR_KEYS = ["primary", "accent", "background"] as const;

/**
 * The original Joker look. Its colors live in globals.css and apply whenever no
 * color is stored; these hex versions are close matches for swatches and pickers.
 */
export const FOUNDING: Palette = {
  name: "Joker",
  primary: "#8ff04a",
  accent: "#8f2be0",
  background: "#1d1030",
};

/** Soft, low-glare palettes that can be picked in Site settings. */
export const PALETTES: Palette[] = [
  { name: "Ocean Calm", primary: "#7dd3e8", accent: "#2b6cb0", background: "#0f2a44" },
  { name: "Sage Garden", primary: "#a8d5a2", accent: "#3f7d5c", background: "#14291f" },
  { name: "Lavender Mist", primary: "#c9b6f2", accent: "#6a55a8", background: "#231b3a" },
  { name: "Warm Sand", primary: "#e8c99b", accent: "#9a5b3c", background: "#2c1f17" },
  { name: "Rose Dusk", primary: "#f2b5c0", accent: "#9c4766", background: "#2f1722" },
  { name: "Nordic Slate", primary: "#a9c1d9", accent: "#4c6a8a", background: "#1c2530" },
  { name: "Twilight Teal", primary: "#8fe0cf", accent: "#2f6f7e", background: "#10292d" },
  { name: "Forest Night", primary: "#8fcf9f", accent: "#2e6b4a", background: "#0e2418" },
  { name: "Olive Grove", primary: "#cdd08a", accent: "#6f7536", background: "#23260f" },
  { name: "Golden Hour", primary: "#f2cf7a", accent: "#a8662a", background: "#2b200c" },
  { name: "Terracotta", primary: "#f0a98a", accent: "#a14a32", background: "#30170f" },
  { name: "Peach Sorbet", primary: "#ffc9a8", accent: "#b0596a", background: "#2f1a1c" },
  { name: "Cherry Blossom", primary: "#f7c6dc", accent: "#a34f86", background: "#2d1528" },
  { name: "Plum Wine", primary: "#dda6d8", accent: "#7d3a78", background: "#2a1029" },
  { name: "Midnight Indigo", primary: "#a5b4fc", accent: "#4650b5", background: "#14173a" },
  { name: "Sky Drift", primary: "#a3d8ff", accent: "#3a78b8", background: "#12233a" },
  { name: "Arctic Mint", primary: "#b5f0e0", accent: "#34806f", background: "#0f2825" },
  { name: "Mocha Cream", primary: "#dcc0a8", accent: "#7a5544", background: "#261a15" },
  { name: "Soft Graphite", primary: "#d0d3d8", accent: "#5f6670", background: "#1d1f22" },
  { name: "Northern Lights", primary: "#9ff0b8", accent: "#5a4fae", background: "#101c33" },
];

const isHex = (v: unknown): v is string =>
  typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

/** True while no color is stored, so the founding palette applies. */
export const isFounding = (theme: Json) =>
  COLOR_KEYS.every((key) => !isHex(theme[key]));

/** The colors in use, with founding ones standing in for any not set. */
export const colorsOf = (theme: Json): Colors =>
  Object.fromEntries(
    COLOR_KEYS.map((key) => [key, isHex(theme[key]) ? theme[key] : FOUNDING[key]]),
  ) as unknown as Colors;

/** The owner's own saved palettes; malformed entries are skipped. */
export const savedPalettes = (theme: Json): Palette[] =>
  Array.isArray(theme.saved)
    ? (theme.saved as Partial<Palette>[]).filter(
        (p): p is Palette =>
          typeof p?.name === "string" && COLOR_KEYS.every((key) => isHex(p[key])),
      )
    : [];

/** sRGB hex to OKLCH (lightness 0-1, chroma, hue in degrees). */
function toOklch(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    c: Math.hypot(a, bb),
    h: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360,
  };
}

const oklch = (l: number, c: number, h: number) =>
  `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** Surface colors from globals.css as lightness and chroma; a palette supplies the hue. */
const SURFACES: [string, number, number][] = [
  ["--background", 0.135, 0.03],
  ["--foreground", 0.965, 0.01],
  ["--card", 0.185, 0.045],
  ["--card-foreground", 0.965, 0.01],
  ["--popover", 0.2, 0.05],
  ["--popover-foreground", 0.965, 0.01],
  ["--muted", 0.23, 0.045],
  ["--muted-foreground", 0.74, 0.045],
  ["--accent", 0.3, 0.12],
  ["--accent-foreground", 0.86, 0.13],
  ["--border", 0.31, 0.06],
  ["--input", 0.33, 0.06],
  ["--sidebar", 0.16, 0.04],
];

/**
 * CSS variables that recolor the site and admin; empty for the founding palette.
 * Use with the `theme-root` class, which supplies the founding values.
 * Any pick stays readable: the main color is kept light enough for text, the
 * second dark enough under white, and the background only lends its tint.
 */
export function themeStyle(theme: Json): CSSProperties {
  if (isFounding(theme)) return {};
  const vars: Record<string, string> = {};
  const { primary, accent, background } = theme;

  if (isHex(primary)) {
    const { l, c, h } = toOklch(primary);
    const color = l < 0.65 ? oklch(0.65, c, h) : primary;
    for (const name of ["--primary", "--ring", "--highlight", "--chart-1"])
      vars[name] = color;
    vars["--primary-foreground"] = oklch(0.16, Math.min(c, 0.04), h);
  }
  if (isHex(accent)) {
    const { l, c, h } = toOklch(accent);
    const depth = clamp(l, 0.35, 0.54);
    vars["--secondary"] = depth === l ? accent : oklch(depth, c, h);
    vars["--chart-2"] = oklch(Math.max(l, 0.68), c, h);
    vars["--panel-h"] = h.toFixed(1);
    vars["--panel-c"] = clamp(c / 0.24, 0, 1).toFixed(2);
  }
  if (isHex(background)) {
    const { c, h } = toOklch(background);
    const strength = clamp(c / 0.05, 0, 1);
    for (const [name, l, chroma] of SURFACES)
      vars[name] = oklch(l, chroma * strength, h);
    vars["--stage-h"] = vars["--stage-h2"] = h.toFixed(1);
    vars["--stage-c"] = strength.toFixed(2);
  }

  // Small decorative accents follow the palette instead of staying orange and green.
  vars["--chart-3"] = "color-mix(in oklab, var(--primary) 75%, var(--chart-2))";
  vars["--chart-4"] = "color-mix(in oklab, var(--primary) 45%, var(--chart-2))";
  vars["--chart-5"] = "color-mix(in oklab, var(--primary) 65%, white)";
  vars["--blend"] = "color-mix(in oklab, var(--primary), var(--chart-2))";
  vars["--leaf"] = "color-mix(in oklab, var(--primary) 70%, var(--secondary))";
  return vars as CSSProperties;
}
