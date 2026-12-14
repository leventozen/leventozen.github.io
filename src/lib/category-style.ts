import { slugify } from "./taxonomy";

export interface CategoryStyle {
  dot: string;
  badge: string;
  accentHex: string;
  motif: "security" | "reliability" | "kubernetes" | "distributed" | "default";
}

const CATEGORY_STYLES: Record<string, CategoryStyle> = {
  "security-engineering": {
    dot: "bg-rose-600 dark:bg-rose-400",
    badge:
      "bg-rose-500/10 text-rose-700 border-rose-500/20 dark:bg-rose-400/12 dark:text-rose-300 dark:border-rose-400/20",
    accentHex: "#e11d48",
    motif: "security",
  },
  reliability: {
    dot: "bg-emerald-600 dark:bg-emerald-400",
    badge:
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:bg-emerald-400/12 dark:text-emerald-300 dark:border-emerald-400/20",
    accentHex: "#059669",
    motif: "reliability",
  },
  kubernetes: {
    dot: "bg-blue-600 dark:bg-blue-400",
    badge:
      "bg-blue-500/10 text-blue-700 border-blue-500/20 dark:bg-blue-400/12 dark:text-blue-300 dark:border-blue-400/20",
    accentHex: "#2563eb",
    motif: "kubernetes",
  },
  "distributed-systems": {
    dot: "bg-amber-600 dark:bg-amber-400",
    badge:
      "bg-amber-500/10 text-amber-800 border-amber-500/25 dark:bg-amber-400/12 dark:text-amber-300 dark:border-amber-400/20",
    accentHex: "#d97706",
    motif: "distributed",
  },
};

const DEFAULT_STYLE: CategoryStyle = {
  dot: "bg-primary-main",
  badge:
    "bg-primary-main/10 text-primary-main border-primary-main/20",
  accentHex: "#2563eb",
  motif: "default",
};

export function getCategoryStyle(category?: string): CategoryStyle {
  if (!category) return DEFAULT_STYLE;
  return CATEGORY_STYLES[slugify(category)] ?? DEFAULT_STYLE;
}
