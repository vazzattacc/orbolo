/**
 * English / Spanish. English is the default and lives at the root; Spanish,
 * once a page is translated, under /es. Which pages exist in Spanish is
 * decided per page by src/lib/site/published-locales.ts (FR-GEN6-006).
 * The locale is read from the URL, so any component can ask for it with
 * useI18n(Astro.url). Interface text comes from the `site` collection.
 */
export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

const PREFIX = "/es";

export function getLocale(url: URL): Locale {
  return url.pathname === PREFIX || url.pathname.startsWith(`${PREFIX}/`) ? "es" : "en";
}

/** The route with any locale prefix removed: "/es/capital/" → "/capital", "/es" → "/". */
export function stripLocale(pathname: string): string {
  let path = pathname;
  if (path === PREFIX || path.startsWith(`${PREFIX}/`)) path = path.slice(PREFIX.length) || "/";
  if (path.length > 1) path = path.replace(/\/$/, "");
  return path;
}

/**
 * An internal link for the given locale. Anchors, external URLs and
 * anything not starting with "/" pass through untouched, so content can
 * keep writing plain English routes ("/contact", "#projects").
 */
export function localizePath(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const [path, hash = ""] = href.split("#");
  const base = stripLocale(path);
  const localized = locale === DEFAULT_LOCALE ? base : base === "/" ? PREFIX : `${PREFIX}${base}`;
  return hash ? `${localized}#${hash}` : localized;
}

/** Content-collection entry id for a page in a locale: "capital" / "capital-es". */
export function localizedId<T extends string>(base: T, locale: Locale): T | `${T}-es` {
  return locale === DEFAULT_LOCALE ? base : `${base}-es`;
}

export function useI18n(url: URL): { locale: Locale; path: (href: string) => string } {
  const locale = getLocale(url);
  return { locale, path: (href) => localizePath(href, locale) };
}
