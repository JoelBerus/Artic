/**
 * Minimal Tailwind class-token helpers for the Phase 1 properties panel.
 * Replaces the token of a given "family" inside a className string without
 * touching anything else (Phase 3 swaps this for config-aware mapping).
 */

export interface TokenFamily {
  label: string;
  /** Matches the class tokens this family owns (e.g. p-4, px-6). */
  pattern: RegExp;
  options: string[];
}

export const FAMILIES: Record<string, TokenFamily> = {
  fontSize: {
    label: "Font size",
    pattern: /^text-(xs|sm|base|lg|xl|[2-9]xl)$/,
    options: ["text-xs", "text-sm", "text-base", "text-lg", "text-xl", "text-2xl", "text-3xl", "text-4xl", "text-5xl"],
  },
  fontWeight: {
    label: "Weight",
    pattern: /^font-(thin|light|normal|medium|semibold|bold|extrabold|black)$/,
    options: ["font-normal", "font-medium", "font-semibold", "font-bold", "font-extrabold"],
  },
  padding: {
    label: "Padding",
    pattern: /^p-(\d+(\.\d+)?|px)$/,
    options: ["p-0", "p-1", "p-2", "p-3", "p-4", "p-5", "p-6", "p-8", "p-10", "p-12"],
  },
  rounded: {
    label: "Radius",
    pattern: /^rounded(-(none|sm|md|lg|xl|2xl|3xl|full))?$/,
    options: ["rounded-none", "rounded-sm", "rounded-md", "rounded-lg", "rounded-xl", "rounded-2xl", "rounded-full"],
  },
};

export const TEXT_COLORS = [
  "text-white", "text-slate-900", "text-slate-600", "text-slate-500",
  "text-brand-600", "text-brand-700", "text-emerald-600", "text-rose-600", "text-amber-600",
];
export const BG_COLORS = [
  "bg-white", "bg-slate-50", "bg-slate-100", "bg-slate-900",
  "bg-brand-50", "bg-brand-500", "bg-brand-600", "bg-emerald-50", "bg-rose-50", "bg-transparent",
];

/** CSS color previews for swatches (subset of the demo's palette). */
export const SWATCH_CSS: Record<string, string> = {
  "text-white": "#ffffff", "text-slate-900": "#0f172a", "text-slate-600": "#475569",
  "text-slate-500": "#64748b", "text-brand-600": "#1a66e8", "text-brand-700": "#1552c2",
  "text-emerald-600": "#059669", "text-rose-600": "#e11d48", "text-amber-600": "#d97706",
  "bg-white": "#ffffff", "bg-slate-50": "#f8fafc", "bg-slate-100": "#f1f5f9",
  "bg-slate-900": "#0f172a", "bg-brand-50": "#eef7ff", "bg-brand-500": "#2b7fff",
  "bg-brand-600": "#1a66e8", "bg-emerald-50": "#ecfdf5", "bg-rose-50": "#fff1f2",
  "bg-transparent": "transparent",
};

export function currentToken(className: string, family: TokenFamily): string | null {
  return className.split(/\s+/).find((c) => family.pattern.test(c)) ?? null;
}

export function setToken(className: string, family: TokenFamily, token: string | null): string {
  const rest = className
    .split(/\s+/)
    .filter(Boolean)
    .filter((c) => !family.pattern.test(c));
  if (token) rest.push(token);
  return rest.join(" ");
}

const COLOR_PATTERNS: Record<"text" | "bg", RegExp> = {
  text: /^text-(white|black|transparent|(slate|gray|zinc|red|rose|amber|emerald|green|blue|brand)-\d+)$/,
  bg: /^bg-(white|black|transparent|(slate|gray|zinc|red|rose|amber|emerald|green|blue|brand)-\d+)(\/\d+)?$/,
};

export function setColor(className: string, kind: "text" | "bg", token: string): string {
  const rest = className
    .split(/\s+/)
    .filter(Boolean)
    .filter((c) => !COLOR_PATTERNS[kind].test(c));
  rest.push(token);
  return rest.join(" ");
}
