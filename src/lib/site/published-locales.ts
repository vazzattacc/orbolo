import { getCollection, type CollectionKey } from "astro:content";
import { localizePath, type Locale } from "@/i18n";
import { getAllPageMeta } from "@/lib/pageMeta/page-meta-repository";

/** The content collection that holds each localized page's copy. */
const PAGE_COLLECTIONS: Record<string, CollectionKey> = {
  "/": "home",
  "/capital": "capital",
  "/markets": "markets",
  "/opportunities": "opportunities",
  "/about": "about",
  "/contact": "contact",
  "/contact/thanks": "contact",
  "/contact/error": "contact",
  "/media": "media",
};

/**
 * The locales a route is published in (FR-GEN6-006). English always; Spanish
 * only when both the page's "<collection>-es" entry and its "/es…" pageMeta
 * entry exist. Page routes, the language switch, hreflang and the sitemap
 * all ask this one function, so they cannot disagree.
 */
export async function getPublishedLocales(route: string): Promise<Locale[]> {
  const collection = PAGE_COLLECTIONS[route];
  if (!collection) return ["en"];
  const esRoute = localizePath(route, "es");
  const hasMeta = (await getAllPageMeta()).some((meta) => meta.route === esRoute);
  if (!hasMeta) return ["en"];
  const entries = await getCollection(collection);
  return entries.some((entry) => entry.id === `${collection}-es`) ? ["en", "es"] : ["en"];
}

/** getStaticPaths for a page under src/pages/[...lang]. */
export async function staticPathsFor(route: string) {
  const locales = await getPublishedLocales(route);
  return locales.map((locale) => ({ params: { lang: locale === "en" ? undefined : locale } }));
}
