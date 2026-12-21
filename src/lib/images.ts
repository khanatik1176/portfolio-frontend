import type { Json, SiteSettings } from "./types";

/** How far the photo is zoomed in, and which part stays visible (percent). */
export interface PhotoCrop {
  zoom: number;
  x: number;
  y: number;
}

/** Style for an image filling its frame, zoomed in on the chosen part. */
export const cropStyle = ({ zoom, x, y }: PhotoCrop) => ({
  objectPosition: `${x}% ${y}%`,
  transformOrigin: `${x}% ${y}%`,
  transform: `scale(${zoom})`,
});

/** An uploaded picture or CV, as the media library lists it. */
export interface MediaFile {
  url: string;
  name: string;
  size: number;
  uploadedAt: string;
}

export interface MediaLibrary {
  photos: MediaFile[];
  cvs: MediaFile[];
}

/** Ways the hero brings a still picture to life, grouped as the picker shows them. */
export const LOOK_GROUPS = {
  Photo: {
    living: "Living photo",
    cinematic: "Cinematic",
    flag: "Waving flag",
  },
  Cartoon: {
    cartoon: "Cartoon",
    comic: "Comic book",
    anime: "Anime",
    sketch: "Pencil sketch",
  },
  Savage: {
    savage: "Savage",
    glitch: "Glitch",
    inferno: "Inferno",
    storm: "Storm",
  },
  Art: {
    painting: "Oil painting",
    popart: "Pop art",
    poster: "Poster",
    halftone: "Halftone",
    pixels: "Pixel wave",
    neon: "Neon",
    hologram: "Hologram",
  },
} as const;
type Groups = typeof LOOK_GROUPS;
export type Effect = { [G in keyof Groups]: keyof Groups[G] }[keyof Groups];
export const EFFECT_KEYS = Object.values(LOOK_GROUPS).flatMap((looks) =>
  Object.keys(looks),
) as Effect[];

export interface Banner {
  url: string;
  effect: Effect;
  /** Across the top of the page, or inside the Joker card. */
  place: "banner" | "card";
  /** Zoom, and which part stays visible (percent). */
  crop: PhotoCrop;
}

export const NEW_BANNER: Omit<Banner, "url"> = {
  effect: "living",
  place: "banner",
  crop: { zoom: 1, x: 50, y: 5 },
};

export interface SiteImages {
  /** The animated hero picture; null leaves the profile photo in the Joker card. */
  banner: Banner | null;
  /** The photo new CVs start with; empty follows the profile photo. */
  cvPhoto: string;
}

const num = (v: unknown, fallback: number, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(max, Math.max(min, v))
    : fallback;

/** The picture choices, stored with the site's look under `theme.images`. */
export function readImages(theme: Json): SiteImages {
  const images = (theme.images ?? {}) as Json;
  const b = (images.banner ?? {}) as Json;
  const crop = (b.crop ?? {}) as Json;
  return {
    banner:
      typeof b.url === "string" && b.url
        ? {
            url: b.url,
            effect: EFFECT_KEYS.includes(b.effect as Effect)
              ? (b.effect as Effect)
              : NEW_BANNER.effect,
            place: b.place === "card" ? "card" : "banner",
            crop: {
              zoom: num(crop.zoom, NEW_BANNER.crop.zoom, 1, 4),
              x: num(crop.x, NEW_BANNER.crop.x, 0, 100),
              y: num(crop.y, NEW_BANNER.crop.y, 0, 100),
            },
          }
        : null,
    cvPhoto: typeof images.cvPhoto === "string" ? images.cvPhoto : "",
  };
}

export const cvPhotoOf = (settings: SiteSettings) =>
  readImages(settings.theme).cvPhoto || settings.avatarUrl || "";
