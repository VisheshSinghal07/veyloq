// How an owner wants visitors to see their pages. Two colours are chosen; every other shade is
// worked out from them, so any choice stays readable.

export const FONTS = {
  veyloq: { label: "VEYLOQ Bold", display: "var(--font-archivo), system-ui, sans-serif", body: "var(--font-archivo), system-ui, sans-serif", weight: 800 },
  classic: { label: "Classic serif", display: "var(--font-cormorant), Georgia, serif", body: "var(--font-manrope), system-ui, sans-serif", weight: 500 },
  modern: { label: "Modern", display: "var(--font-grotesk), system-ui, sans-serif", body: "var(--font-manrope), system-ui, sans-serif", weight: 600 },
  editorial: { label: "Editorial", display: "var(--font-playfair), Georgia, serif", body: "var(--font-manrope), system-ui, sans-serif", weight: 600 },
} as const;

export const CORNERS = {
  sharp: { label: "Sharp", button: "0px", panel: "0px", input: "0px" },
  soft: { label: "Soft", button: "0.6rem", panel: "0.85rem", input: "0.6rem" },
  round: { label: "Round", button: "999px", panel: "1.4rem", input: "0.85rem" },
} as const;

/** Each choice is a fixed set of style rules. The empty one is the design as it comes. */
export const BUTTONS = {
  solid: { label: "Solid", css: "" },
  outline: { label: "Outline", css: "background:transparent;color:var(--brand);border-color:var(--brand)" },
  glow: { label: "Glow", css: "box-shadow:0 0 1.75rem -0.25rem var(--brand)" },
} as const;

export const BACKDROPS = {
  glow: { label: "Soft glow", css: "" },
  plain: { label: "Plain", css: "background:var(--color-ink)" },
  grid: {
    label: "Fine grid",
    css: "background:linear-gradient(color-mix(in srgb,var(--color-pearl) 6%,transparent) 1px,transparent 1px) 0 0/3.5rem 3.5rem,linear-gradient(90deg,color-mix(in srgb,var(--color-pearl) 6%,transparent) 1px,transparent 1px) 0 0/3.5rem 3.5rem,var(--color-ink)",
  },
} as const;

export const MOTION = {
  none: { label: "Still", css: "*,*::before,*::after{animation:none!important;transition:none!important}.js [data-reveal]{opacity:1;translate:none}.intro{display:none}" },
  subtle: { label: "Subtle", css: "" },
  lively: {
    label: "Lively",
    // The global reduced-motion rule still wins for visitors who ask for less movement.
    css: "@media (prefers-reduced-motion:no-preference){.js [data-reveal]:not(.in){translate:0 3.5rem;scale:0.96}.js [data-reveal]{transition:opacity 0.8s ease,translate 0.8s cubic-bezier(0.2,0.9,0.3,1.3),scale 0.8s ease,border-color 0.35s ease,transform 0.35s ease;transition-delay:var(--delay,0ms),var(--delay,0ms),var(--delay,0ms),0ms,0ms}.portrait{animation:portrait-in 1s ease var(--enter) both,float 6s ease-in-out calc(var(--enter) + 1s) infinite}.portrait::before{animation:glint 4s ease calc(var(--enter) + 0.9s) infinite}.cover::before,.cover .banner{animation:settle 1.8s ease both,drift 14s ease-in-out 1.8s infinite alternate}}",
  },
} as const;

export type Theme = {
  buttons: keyof typeof BUTTONS;
  backdrop: keyof typeof BACKDROPS;
  motion: keyof typeof MOTION;
  background: string;
  accent: string;
  font: keyof typeof FONTS;
  corners: keyof typeof CORNERS;
  intro: boolean;
};

export const DEFAULT_THEME: Theme = { background: "#050505", accent: "#d4af37", font: "veyloq", corners: "sharp", intro: false, buttons: "solid", backdrop: "glow", motion: "subtle" };

export const PRESETS = [
  { name: "Black & gold", background: "#050505", accent: "#d4af37" },
  { name: "Midnight", background: "#070d1f", accent: "#c9ab75" },
  { name: "Emerald", background: "#06140f", accent: "#4fd1a5" },
  { name: "Burgundy", background: "#1a070c", accent: "#e7a3a9" },
  { name: "Ivory", background: "#f7f3ea", accent: "#7c5e14" },
  { name: "White & blue", background: "#ffffff", accent: "#1d4ed8" },
];

/** Company colours that were never changed. Such a company follows the owner's theme. */
export const UNSET_COMPANY_COLOURS = { primary: "#c9ab75", secondary: "#0c1430" };

const HEX = /^#[0-9a-f]{6}$/i;

/** Anything missing or unexpected falls back to the default, so only safe values reach the page. */
export function parseTheme(row?: Partial<Record<keyof Theme, unknown>> | null): Theme {
  const hex = (value: unknown, fallback: string) => (typeof value === "string" && HEX.test(value) ? value.toLowerCase() : fallback);
  return {
    background: hex(row?.background, DEFAULT_THEME.background),
    accent: hex(row?.accent, DEFAULT_THEME.accent),
    font: typeof row?.font === "string" && row.font in FONTS ? (row.font as Theme["font"]) : DEFAULT_THEME.font,
    corners: typeof row?.corners === "string" && row.corners in CORNERS ? (row.corners as Theme["corners"]) : DEFAULT_THEME.corners,
    intro: typeof row?.intro === "boolean" ? row.intro : DEFAULT_THEME.intro,
    buttons: typeof row?.buttons === "string" && row.buttons in BUTTONS ? (row.buttons as Theme["buttons"]) : DEFAULT_THEME.buttons,
    backdrop: typeof row?.backdrop === "string" && row.backdrop in BACKDROPS ? (row.backdrop as Theme["backdrop"]) : DEFAULT_THEME.backdrop,
    motion: typeof row?.motion === "string" && row.motion in MOTION ? (row.motion as Theme["motion"]) : DEFAULT_THEME.motion,
  };
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};
/** `share` of the first colour, the rest of the second. */
export const mix = (a: string, b: string, share: number) => {
  const other = rgb(b);
  return `#${rgb(a).map((v, i) => Math.round(v * share + other[i] * (1 - share)).toString(16).padStart(2, "0")).join("")}`;
};
const readableOn = (surface: string) => (contrast("#ffffff", surface) >= contrast("#0b0a06", surface) ? "#ffffff" : "#0b0a06");

export function palette(theme: Theme, accentChoice = theme.accent) {
  const background = theme.background;
  const text = readableOn(background) === "#ffffff" ? "#f6f4ee" : "#14120e";
  // Move a faint accent towards the text colour until it can be seen on this background.
  let accent = accentChoice;
  for (let step = 0; step < 10 && contrast(accent, background) < 3; step++) accent = mix(accent, text, 0.85);
  return {
    background,
    text,
    accent,
    muted: mix(text, background, 0.68),
    surface: mix(text, background, 0.05),
    highlight: mix(accent, text, 0.75),
    tint: mix(accent, background, 0.09),
    onAccent: readableOn(accent),
    light: text === "#14120e",
  };
}

export function themeVars(theme: Theme): Record<string, string> {
  const p = palette(theme);
  const font = FONTS[theme.font];
  const corners = CORNERS[theme.corners];
  return {
    "--color-ink": p.background,
    "--color-pearl": p.text,
    "--color-white": p.text,
    "--color-silver": p.muted,
    "--color-charcoal": p.surface,
    "--color-midnight": p.tint,
    "--color-gold": p.accent,
    "--color-champagne": p.highlight,
    "--color-electric": p.accent,
    "--brand": p.accent,
    "--brand-deep": p.tint,
    "--on-brand": p.onAccent,
    "--font-display": font.display,
    "--font-sans": font.body,
    "--display-weight": String(font.weight),
    "--r-button": corners.button,
    "--r-panel": corners.panel,
    "--r-input": corners.input,
    colorScheme: p.light ? "light" : "dark",
  };
}

const rule = (selector: string, css: string) => (css ? `${selector}{${css}}` : "");

export const themeCss = (theme: Theme) =>
  `:root{${Object.entries(themeVars(theme)).map(([k, v]) => `${k === "colorScheme" ? "color-scheme" : k}:${v}`).join(";")}}` +
  rule(".btn-primary", BUTTONS[theme.buttons].css) +
  rule(".ambient", BACKDROPS[theme.backdrop].css) +
  MOTION[theme.motion].css;

/** A company's own colours, adjusted to the theme's background. Nothing when it was never changed. */
export function brandVars(theme: Theme, colours: { primary: string; secondary: string }): Record<string, string> | undefined {
  const is = (a: string, b: string) => a.toLowerCase() === b;
  if (is(colours.primary, UNSET_COMPANY_COLOURS.primary) && is(colours.secondary, UNSET_COMPANY_COLOURS.secondary)) return undefined;
  const p = palette(theme, colours.primary);
  return { "--brand": p.accent, "--on-brand": p.onAccent, "--brand-deep": p.light ? p.tint : colours.secondary };
}
