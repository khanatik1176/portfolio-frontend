import { fmtMonth } from "@/components/sections/types";
import { cropStyle, cvPhotoOf, type PhotoCrop } from "./images";
import type { Json, Portfolio, Section } from "./types";

/* ---------- Content: what the CV says ---------- */

/** Standard headings, because applicant tracking systems look for these words. */
export const KINDS = {
  summary: "Summary",
  experience: "Work Experience",
  projects: "Projects",
  skills: "Skills",
  education: "Education",
  publications: "Publications",
  awards: "Awards",
  certifications: "Certifications",
  languages: "Languages",
  custom: "Custom section",
} as const;
export type Kind = keyof typeof KINDS;
export type SectionKind = Exclude<Kind, "summary">;
export const KIND_KEYS = Object.keys(KINDS) as Kind[];

/** Sections whose entries are a single "Label: values" line. */
export const isInline = (kind: Kind) => kind === "skills" || kind === "languages";

export interface CvItem {
  id: string;
  title: string;
  subtitle: string;
  location: string;
  start: string;
  end: string;
  link: string;
  /** One paragraph per line; a line starting with "-" is a bullet. */
  text: string;
}

export interface CvSection {
  id: string;
  kind: SectionKind;
  title: string;
  items: CvItem[];
}

export interface CvContent {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  /** Profile and website addresses, one per line. */
  links: string;
  summary: string;
  /** Address of the photo, or the uploaded picture itself as a data URL. */
  photo: string;
  photoCrop: PhotoCrop;
  sections: CvSection[];
}

export const NEW_PHOTO_CROP: PhotoCrop = { zoom: 1, x: 50, y: 30 };

/* ---------- Design: how it looks ---------- */

export const FONTS = {
  Arial: "Arial, Helvetica, sans-serif",
  Calibri: "Calibri, Carlito, Arial, sans-serif",
  Verdana: "Verdana, Geneva, sans-serif",
  Georgia: "Georgia, serif",
  Cambria: "Cambria, Georgia, serif",
  "Times New Roman": "'Times New Roman', Times, serif",
  "IBM Plex Serif": "'IBM Plex Serif', Cambria, Georgia, serif",
} as const;
export type Font = keyof typeof FONTS;

/** The one font computers don't come with, served from public/fonts. */
const PLEX_FACES = [
  { file: "400-normal", weight: 400, style: "normal" },
  { file: "600-normal", weight: 700, style: "normal" },
  { file: "400-italic", weight: 400, style: "italic" },
]
  .map(
    (f) =>
      `@font-face { font-family: 'IBM Plex Serif'; font-weight: ${f.weight}; font-style: ${f.style}; src: url(/fonts/ibm-plex-serif-latin-${f.file}.woff2) format("woff2"); }`,
  )
  .join("\n");

export const PAPERS = {
  a4: { label: "A4", width: 210, height: 297 },
  letter: { label: "US Letter", width: 215.9, height: 279.4 },
} as const;

/**
 * Every option keeps the CV readable by applicant tracking systems: one
 * column, common fonts, real text, and no tables or icons. The photo is the
 * only image, and no text depends on it.
 */
export interface CvDesign {
  font: Font;
  paper: keyof typeof PAPERS;
  /** Body text in points. */
  size: number;
  lineHeight: number;
  /** Page margin in millimetres. */
  margin: number;
  /** Space between sections and entries; 1 is normal. */
  spacing: number;
  color: string;
  header: "left" | "center";
  /** Fills the top of the first page with the heading color. */
  band: boolean;
  photo: "none" | "left" | "right" | "top";
  photoShape: "circle" | "rounded" | "square" | "passport";
  /** Photo width in millimetres. */
  photoSize: number;
  heading: "line" | "above" | "plain" | "bar" | "shade";
  uppercase: boolean;
  /** "inline" sits beside the company; some ATS readers detach right-aligned dates from the job. */
  dates: "inline" | "right";
  /** What each job and degree starts with. */
  lead: "title" | "company";
  /** Thin colored line along the top of every page. */
  stripe: boolean;
  stripeColor: string;
  /** Section order; kinds in `hidden` are left out. */
  order: Kind[];
  hidden: Kind[];
}

export const BASE: CvDesign = {
  font: "Arial",
  paper: "a4",
  size: 10.5,
  lineHeight: 1.35,
  margin: 16,
  spacing: 1,
  color: "#1f2937",
  header: "left",
  band: false,
  photo: "none",
  photoShape: "circle",
  photoSize: 30,
  heading: "line",
  uppercase: true,
  dates: "inline",
  lead: "title",
  stripe: false,
  stripeColor: "#0891b2",
  order: KIND_KEYS,
  hidden: [],
};

export interface BuiltInTemplate {
  id: string;
  name: string;
  description: string;
  design: CvDesign;
}

const order = (...first: Kind[]): Kind[] => [
  ...first,
  ...KIND_KEYS.filter((k) => !first.includes(k)),
];

export const TEMPLATES: BuiltInTemplate[] = [
  {
    id: "classic",
    name: "Classic",
    description: "Safe for almost any job application.",
    design: BASE,
  },
  {
    id: "modern",
    name: "Modern",
    description: "Clean, with a touch of blue.",
    design: { ...BASE, font: "Calibri", size: 11, color: "#1d4ed8", uppercase: false },
  },
  {
    id: "technical",
    name: "Technical",
    description: "Skills first, for engineering roles.",
    design: {
      ...BASE,
      font: "Calibri",
      color: "#0f766e",
      heading: "bar",
      uppercase: false,
      order: order("summary", "skills", "experience", "projects"),
    },
  },
  {
    id: "compact",
    name: "Compact",
    description: "Tight spacing to fit more on a page.",
    design: { ...BASE, size: 9.5, lineHeight: 1.22, margin: 12, spacing: 0.65 },
  },
  {
    id: "executive",
    name: "Executive",
    description: "Centered serif for senior roles.",
    design: {
      ...BASE,
      font: "Georgia",
      size: 10.5,
      margin: 20,
      spacing: 1.15,
      color: "#1e3a5f",
      header: "center",
    },
  },
  {
    id: "graduate",
    name: "Graduate",
    description: "Education and projects first.",
    design: {
      ...BASE,
      color: "#6b21a8",
      uppercase: false,
      order: order("summary", "education", "projects", "experience", "skills"),
    },
  },
  {
    id: "academic",
    name: "Academic",
    description: "Education and publications lead.",
    design: {
      ...BASE,
      font: "Times New Roman",
      size: 11.5,
      color: "#111827",
      header: "center",
      order: order("summary", "education", "publications", "experience", "awards"),
    },
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Plain headings and lots of air.",
    design: {
      ...BASE,
      font: "Verdana",
      size: 9.5,
      lineHeight: 1.5,
      margin: 20,
      spacing: 1.25,
      heading: "plain",
      uppercase: false,
    },
  },
  {
    id: "corporate",
    name: "Corporate",
    description: "Navy banner across the top.",
    design: { ...BASE, font: "Calibri", size: 11, color: "#1e3a5f", band: true },
  },
  {
    id: "slate",
    name: "Slate",
    description: "Shaded headings that are quick to scan.",
    design: { ...BASE, color: "#334155", heading: "shade", uppercase: false },
  },
  {
    id: "elegant",
    name: "Elegant",
    description: "Soft serif in deep plum.",
    design: { ...BASE, font: "Cambria", size: 11, margin: 20, color: "#6b2147", header: "center", uppercase: false },
  },
  {
    id: "american",
    name: "American",
    description: "US Letter paper, for jobs in the US and Canada.",
    design: { ...BASE, font: "Times New Roman", size: 11, paper: "letter", margin: 18, color: "#111827", header: "center" },
  },
  {
    id: "portrait",
    name: "Portrait",
    description: "Classic layout, photo on the right.",
    design: { ...BASE, photo: "right" },
  },
  {
    id: "profile",
    name: "Profile",
    description: "Friendly blue, photo on the left.",
    design: { ...BASE, font: "Calibri", size: 11, color: "#1d4ed8", uppercase: false, photo: "left", photoSize: 32 },
  },
  {
    id: "spotlight",
    name: "Spotlight",
    description: "Photo on a bold navy banner.",
    design: { ...BASE, font: "Calibri", size: 11, color: "#1e3a5f", band: true, photo: "left", photoSize: 34 },
  },
  {
    id: "headline",
    name: "Headline",
    description: "Teal banner, skills first.",
    design: { ...BASE, color: "#115e59", band: true, heading: "bar", uppercase: false, photo: "right", photoShape: "rounded", order: order("summary", "skills", "experience", "projects") },
  },
  {
    id: "studio",
    name: "Studio",
    description: "Centered photo above your name.",
    design: { ...BASE, font: "Georgia", size: 10, margin: 20, color: "#7c2d12", header: "center", uppercase: false, photo: "top", photoSize: 34 },
  },
  {
    id: "passport",
    name: "Passport",
    description: "Formal, with a passport-style photo.",
    design: { ...BASE, font: "Times New Roman", size: 11.5, color: "#111827", photo: "right", photoShape: "passport" },
  },
  {
    id: "fresh",
    name: "Fresh",
    description: "Green and shaded, education first.",
    design: { ...BASE, color: "#166534", heading: "shade", uppercase: false, photo: "left", photoShape: "rounded", order: order("summary", "education", "projects", "experience", "skills") },
  },
  {
    id: "snapshot",
    name: "Snapshot",
    description: "Small photo and tight spacing.",
    design: { ...BASE, size: 9.5, lineHeight: 1.22, margin: 12, spacing: 0.65, color: "#3730a3", photo: "right", photoSize: 22 },
  },
];

/* ---------- Saved records ---------- */

export interface CvTemplate {
  id: string;
  name: string;
  design: CvDesign;
}

export interface Cv extends CvTemplate {
  content: CvContent;
  updatedAt: string;
}

const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown, fallback: number, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T) =>
  options.includes(v as T) ? (v as T) : fallback;
const isKind = (v: unknown): v is Kind => KIND_KEYS.includes(v as Kind);

/** Fills gaps in stored JSON, so records saved by an older version still open. */
export function readDesign(raw: unknown): CvDesign {
  const d = (raw ?? {}) as Json;
  const stored = Array.isArray(d.order) ? [...new Set(d.order.filter(isKind))] : [];
  return {
    font: oneOf(d.font, Object.keys(FONTS) as Font[], BASE.font),
    paper: oneOf(d.paper, ["a4", "letter"], BASE.paper),
    size: num(d.size, BASE.size, 9, 13),
    lineHeight: num(d.lineHeight, BASE.lineHeight, 1.1, 1.7),
    margin: num(d.margin, BASE.margin, 10, 28),
    spacing: num(d.spacing, BASE.spacing, 0.5, 1.6),
    color: isHex(d.color) ? d.color : BASE.color,
    header: oneOf(d.header, ["left", "center"], BASE.header),
    band: d.band === true,
    photo: oneOf(d.photo, ["none", "left", "right", "top"], BASE.photo),
    photoShape: oneOf(d.photoShape, ["circle", "rounded", "square", "passport"], BASE.photoShape),
    photoSize: num(d.photoSize, BASE.photoSize, 18, 45),
    heading: oneOf(d.heading, ["line", "above", "plain", "bar", "shade"], BASE.heading),
    uppercase: typeof d.uppercase === "boolean" ? d.uppercase : BASE.uppercase,
    dates: oneOf(d.dates, ["inline", "right"], BASE.dates),
    lead: oneOf(d.lead, ["title", "company"], BASE.lead),
    stripe: d.stripe === true,
    stripeColor: isHex(d.stripeColor) ? d.stripeColor : BASE.stripeColor,
    order: order(...stored),
    hidden: Array.isArray(d.hidden) ? d.hidden.filter(isKind) : [],
  };
}

const newId = () => Math.random().toString(36).slice(2, 10);

export const newItem = (patch: Partial<CvItem> = {}): CvItem => ({
  title: "",
  subtitle: "",
  location: "",
  start: "",
  end: "",
  link: "",
  text: "",
  ...patch,
  id: newId(),
});

export const newSection = (kind: SectionKind, items: CvItem[] = [newItem()]): CvSection => ({
  id: newId(),
  kind,
  title: kind === "custom" ? "" : KINDS[kind],
  items,
});

export function readContent(raw: unknown): CvContent {
  const c = (raw ?? {}) as Json;
  const list = (v: unknown) => (Array.isArray(v) ? (v as Json[]) : []);
  const crop = (c.photoCrop ?? {}) as Json;
  return {
    name: str(c.name),
    title: str(c.title),
    email: str(c.email),
    phone: str(c.phone),
    location: str(c.location),
    links: str(c.links),
    summary: str(c.summary),
    photo: str(c.photo),
    photoCrop: {
      zoom: num(crop.zoom, NEW_PHOTO_CROP.zoom, 1, 4),
      x: num(crop.x, NEW_PHOTO_CROP.x, 0, 100),
      y: num(crop.y, NEW_PHOTO_CROP.y, 0, 100),
    },
    sections: list(c.sections)
      .filter((s) => isKind(s?.kind) && s.kind !== "summary")
      .map((s) => ({
        id: str(s.id) || newId(),
        kind: s.kind as SectionKind,
        title: str(s.title),
        items: list(s.items).map((i) => ({
          id: str(i.id) || newId(),
          title: str(i.title),
          subtitle: str(i.subtitle),
          location: str(i.location),
          start: str(i.start),
          end: str(i.end),
          link: str(i.link),
          text: str(i.text),
        })),
      })),
  };
}

export const readCv = (raw: Json): Cv => ({
  id: str(raw.id),
  name: str(raw.name),
  updatedAt: str(raw.updatedAt),
  content: readContent(raw.content),
  design: readDesign(raw.design),
});

export const readTemplate = (raw: Json): CvTemplate => ({
  id: str(raw.id),
  name: str(raw.name),
  design: readDesign(raw.design),
});

/* ---------- Filling a CV from the portfolio ---------- */

function kindOf(section: Section): SectionKind | null {
  switch (section.type) {
    case "EXPERIENCE":
      return "experience";
    case "PROJECTS":
      return "projects";
    case "SKILLS":
      return "skills";
    case "EDUCATION":
      return "education";
    case "CUSTOM":
      if (section.content.layout === "publications") return "publications";
      if (/award|honou?r|recognition/i.test(`${section.slug} ${section.title}`)) return "awards";
      if (/certif|licen[cs]e/i.test(`${section.slug} ${section.title}`)) return "certifications";
      if (/language/i.test(`${section.slug} ${section.title}`)) return "languages";
      return "custom";
    default:
      return null;
  }
}

/** Social networks recruiters don't expect on a CV. */
const PERSONAL = /facebook|instagram|tiktok|snapchat/i;

export function fromPortfolio({ settings, sections }: Portfolio): CvContent {
  const about = sections.find((s) => s.type === "ABOUT")?.content.body;
  const jobs = sections.find((s) => s.type === "EXPERIENCE")?.items ?? [];
  const current = jobs.find((j) => j.startDate && !j.endDate) ?? jobs[0];

  return {
    name: settings.ownerName,
    title: current?.title ?? "",
    email: settings.email ?? "",
    phone: "",
    location: settings.location ?? "",
    links: settings.socials
      .filter((s) => !PERSONAL.test(`${s.platform} ${s.url}`))
      .map((s) => s.url)
      .join("\n"),
    summary: str(about) || settings.bio,
    photo: cvPhotoOf(settings),
    // Head and shoulders in the original waist-up photo; adjustable in the editor.
    photoCrop:
      cvPhotoOf(settings) === "/images/profile.jpg"
        ? { zoom: 2, x: 63, y: 15 }
        : NEW_PHOTO_CROP,
    sections: sections.flatMap((section) => {
      const kind = kindOf(section);
      if (!kind || section.items.length === 0) return [];
      const items = section.items.map((item) => {
        const data = item.data;
        if (isInline(kind))
          return newItem({ title: item.title, text: item.tags.join(", ") });
        const highlights = Array.isArray(data.highlights) ? data.highlights.map(str).filter(Boolean) : [];
        const grade = str(data.grade) && `${str(data.gradeLabel) || "Grade"}: ${str(data.grade)}`;
        const tools = kind === "experience" || kind === "projects" ? item.tags.join(", ") : "";
        return newItem({
          title: item.title,
          subtitle: item.subtitle ?? "",
          location: str(data.location),
          start: item.startDate ? fmtMonth(item.startDate) : "",
          end: item.endDate ? fmtMonth(item.endDate) : item.startDate ? "Present" : "",
          link: item.link ?? "",
          text: [
            item.description ?? "",
            grade,
            ...highlights.map((h) => `- ${h}`),
            tools && `Technologies: ${tools}`,
          ]
            .filter(Boolean)
            .join("\n"),
        });
      });
      const made = newSection(kind, items);
      return [kind === "custom" ? { ...made, title: section.title } : made];
    }),
  };
}

/* ---------- Turning it into a printable page ---------- */

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

const lines = (s: string) =>
  s
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

/** The address as readable text, linked when it's a web address. */
function linkHtml(raw: string) {
  const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const label = raw.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
  return URL.canParse(url) ? `<a href="${esc(url)}">${esc(label).replace(/[/_]/g, "$&<wbr>")}</a>` : esc(raw);
}

function textHtml(text: string) {
  let html = "";
  let open = false;
  for (const line of lines(text)) {
    const bullet = /^[-•*]\s*/.test(line);
    if (bullet !== open) html += bullet ? "<ul>" : "</ul>";
    open = bullet;
    html += bullet ? `<li>${esc(line.replace(/^[-•*]\s*/, ""))}</li>` : `<p>${esc(line)}</p>`;
  }
  return html + (open ? "</ul>" : "");
}

const isEmpty = (i: CvItem) =>
  ![i.title, i.subtitle, i.location, i.start, i.end, i.link, i.text].some((v) => v.trim());

function itemHtml(item: CvItem, kind: Kind, design: CvDesign) {
  const dates = esc([item.start, item.end].filter(Boolean).join(" - "));
  const right = design.dates === "right";
  const company =
    design.lead === "company" &&
    (kind === "experience" || kind === "education") &&
    Boolean(item.subtitle.trim());
  const [first, second] = company ? [item.subtitle, item.title] : [item.title, item.subtitle];
  const row = (left: string, side: string) =>
    `<div class="row">${left}${side ? `<span class="dates">${side}</span>` : ""}</div>`;
  const place = [
    [second, item.location].filter(Boolean).map(esc).join(", "),
    right ? "" : dates,
  ]
    .filter(Boolean)
    .join(" | ");
  const head =
    company && right
      ? row(`<h3>${esc(first)}</h3>`, esc(item.location)) + row(`<p>${esc(second)}</p>`, dates)
      : row(`<h3>${esc(first)}</h3>`, right ? dates : "") +
        (place ? `<p class="place">${place}</p>` : "");
  return `<div class="item">
${head}
${textHtml(item.text)}${item.link.trim() ? `<p>${linkHtml(item.link.trim())}</p>` : ""}</div>`;
}

/** The sections that will print, in the design's order. */
export function visibleSections(content: CvContent, design: CvDesign) {
  return design.order
    .filter((kind) => !design.hidden.includes(kind))
    .flatMap((kind): { kind: Kind; title: string; section?: CvSection }[] =>
      kind === "summary"
        ? content.summary.trim()
          ? [{ kind, title: KINDS.summary }]
          : []
        : content.sections
            .filter((s) => s.kind === kind && s.items.some((i) => !isEmpty(i)))
            .map((section) => ({ kind, title: section.title || KINDS[kind], section })),
    );
}

export function cvBody(content: CvContent, design: CvDesign) {
  const contact = [
    content.email.trim() &&
      `<a href="mailto:${esc(content.email.trim())}">${esc(content.email.trim())}</a>`,
    esc(content.phone.trim()),
    esc(content.location.trim()),
    ...lines(content.links).map(linkHtml),
  ].filter(Boolean);

  const sections = visibleSections(content, design).map(({ kind, title, section }) => {
    const body = !section
      ? textHtml(content.summary)
      : section.items
          .filter((i) => !isEmpty(i))
          .map((i) =>
            isInline(kind)
              ? `<p>${i.title ? `<strong>${esc(i.title)}${i.text ? ":" : ""}</strong> ` : ""}${esc(lines(i.text).join(", "))}</p>`
              : itemHtml(i, kind, design),
          )
          .join("");
    return `<section><h2>${esc(title)}</h2>${body}</section>`;
  });

  const crop = cropStyle(content.photoCrop);
  const photo =
    design.photo !== "none" && content.photo
      ? `<div class="photo"><img src="${esc(content.photo)}" alt="" decoding="sync" style="object-position:${crop.objectPosition};transform-origin:${crop.transformOrigin};transform:${crop.transform}"></div>`
      : "";

  return `${design.stripe ? '<div class="stripe"></div>' : ""}<header>${photo}<div class="who"><h1>${esc(content.name) || "Your name"}</h1>
${content.title.trim() ? `<p class="title">${esc(content.title)}</p>` : ""}
<p class="contact">${contact.map((c) => `<span>${c}</span>`).join(" | ")}</p></div></header>
${sections.join("\n")}`;
}

export function cvCss(d: CvDesign) {
  const paper = PAPERS[d.paper];
  const photoHeight = d.photoShape === "passport" ? d.photoSize * 1.25 : d.photoSize;
  const gap = (pt: number) => `${(pt * d.spacing).toFixed(1)}pt`;
  return `${d.font === "IBM Plex Serif" ? PLEX_FACES : ""}
@page { size: ${paper.width}mm ${paper.height}mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { background: #fff; color-scheme: light; }
body {
  width: ${paper.width}mm; padding: ${d.margin}mm;
  /* Repeats the padding on every printed page, without the browser's own date and URL lines. */
  -webkit-box-decoration-break: clone; box-decoration-break: clone;
  font: ${d.size}pt/${d.lineHeight} ${FONTS[d.font]}; color: #1a1a1a; overflow-wrap: anywhere;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
a { color: inherit; text-decoration: none; }
header {
  text-align: ${d.header};
  ${d.photo === "left" || d.photo === "right" ? `display: flex; align-items: center; gap: 6mm; flex-direction: ${d.photo === "left" ? "row" : "row-reverse"};` : ""}
  ${d.band ? `background: ${d.color}; color: #fff; margin: -${d.margin}mm -${d.margin}mm 0; padding: ${d.margin * 0.65}mm ${d.margin}mm;` : ""}
}
.who { flex: 1; min-width: 0; }
.photo {
  flex-shrink: 0; overflow: hidden; width: ${d.photoSize}mm; height: ${photoHeight}mm;
  border-radius: ${{ circle: "50%", rounded: "3mm", square: "0", passport: "0" }[d.photoShape]};
  ${d.photo === "top" ? `margin: 0 ${d.header === "center" ? "auto" : "0"} 3mm;` : ""}
}
.photo img { display: block; width: 100%; height: 100%; object-fit: cover; }
h1 { font-size: ${(d.size * 2.1).toFixed(1)}pt; line-height: 1.15; color: ${d.band ? "inherit" : d.color}; }
${d.heading === "above" && !d.band ? "h1 { border-bottom: 1.5pt solid #d4d4d4; padding-bottom: 4pt; margin-bottom: 4pt; }" : ""}
${d.stripe ? `/* Fixed, so it prints on every page. */
.stripe { position: fixed; top: 0; left: 0; right: 0; height: 1mm; background: ${d.stripeColor}; }` : ""}
.title { font-size: ${(d.size * 1.15).toFixed(1)}pt; margin-top: 2pt; }
.contact { margin-top: 4pt; font-size: ${(d.size * 0.95).toFixed(1)}pt; }
.contact span { display: inline-block; }
section { margin-top: ${gap(13)}; }
h2 {
  font-size: ${(d.size * 1.15).toFixed(1)}pt; line-height: 1.25; color: ${d.color};
  margin-bottom: ${gap(5)}; break-after: avoid;
  ${d.uppercase ? "text-transform: uppercase; letter-spacing: 0.04em;" : ""}
  ${d.heading === "line" ? `border-bottom: 0.75pt solid ${d.color}; padding-bottom: 2pt;` : ""}
  ${d.heading === "above" ? "border-top: 0.75pt solid #d4d4d4; padding-top: 5pt;" : ""}
  ${d.heading === "shade" ? `background: color-mix(in srgb, ${d.color} 10%, white); padding: 2pt 6pt;` : ""}
  ${d.heading === "bar" ? `border-left: 3pt solid ${d.color}; padding-left: 6pt;` : ""}
}
.item + .item { margin-top: ${gap(8)}; }
.row { display: flex; justify-content: space-between; gap: 12pt; break-after: avoid; }
h3 { font-size: 1em; }
.dates { flex-shrink: 0; color: #444; }
.place { font-style: italic; break-after: avoid; }
ul { padding-left: 14pt; margin-top: 1.5pt; }
li { margin-top: ${gap(1)}; }
p, li { orphans: 2; widows: 2; }
`;
}

/** A complete page: shown in the preview and handed to the browser to print. */
export const cvHtml = (content: CvContent, design: CvDesign) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(content.name || "CV")}</title><style id="cv-style">${cvCss(design)}</style></head><body>${cvBody(content, design)}</body></html>`;

/* ---------- ATS check ---------- */

export interface Check {
  ok: boolean;
  label: string;
  /** What to do about it, when it isn't ok. */
  fix: string;
}

/** Contrast of a hex color against white paper. */
function contrastOnWhite(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

/** Common reasons a CV is misread or scored low. `pages` comes from the preview. */
export function atsChecks(content: CvContent, design: CvDesign, pages: number): Check[] {
  const shown = visibleSections(content, design);
  const items = (kind: Kind) =>
    shown.filter((s) => s.kind === kind).flatMap((s) => s.section?.items ?? []);
  const jobs = items("experience");
  const bullets = jobs.flatMap((j) => lines(j.text).filter((l) => /^[-•*]/.test(l)));
  const words = content.summary.trim().split(/\s+/).filter(Boolean).length;

  return [
    { ok: /^\S+@\S+\.\S+$/.test(content.email.trim()), label: "Email address", fix: "Add a valid email address." },
    { ok: content.phone.replace(/\D/g, "").length >= 7, label: "Phone number", fix: "Add a phone number with the country code." },
    { ok: Boolean(content.location.trim()), label: "Location", fix: "Add your city and country." },
    { ok: Boolean(content.title.trim()), label: "Job title", fix: "Add the job title you're applying for." },
    { ok: words >= 20 && words <= 90 && shown.some((s) => s.kind === "summary"), label: "Short summary", fix: `Aim for 20 to 90 words; yours has ${words}${shown.some((s) => s.kind === "summary") ? "" : ", and it isn't shown"}.` },
    { ok: items("skills").length > 0, label: "Skills section", fix: "List the skills named in the job post that you really have." },
    { ok: items("education").length > 0, label: "Education section", fix: "Add your education." },
    { ok: jobs.length > 0 && jobs.every((j) => j.title.trim() && j.subtitle.trim()), label: "Job titles and companies", fix: "Give every job a title and a company." },
    { ok: jobs.length > 0 && jobs.every((j) => j.start.trim() && j.end.trim()), label: "Job dates", fix: "Give every job a start and end date, such as Oct 2025 and Present." },
    { ok: jobs.length > 0 && jobs.every((j) => lines(j.text).some((l) => /^[-•*]/.test(l))), label: "Bullet points under each job", fix: 'Start lines with "-" to describe what you did as bullets.' },
    { ok: bullets.some((b) => /\d/.test(b)), label: "Results with numbers", fix: "Add true figures where you can, such as users served or time saved." },
    { ok: design.dates === "inline", label: "Dates beside the company", fix: "Some systems separate right-aligned dates from the job. Under Design, set Dates to Beside company." },
    { ok: design.photo === "none" || !content.photo, label: "No photo", fix: "Fine where employers expect one. For the US, UK and Canada, or if a job post asks for none, set Photo to None under Design." },
    { ok: pages <= 2, label: "Two pages or fewer", fix: `It's about ${pages} pages. Trim entries or try the Compact template.` },
    { ok: contrastOnWhite(design.color) >= 4.5, label: "Readable heading color", fix: "Pick a darker heading color so it's clear on white paper." },
  ];
}
