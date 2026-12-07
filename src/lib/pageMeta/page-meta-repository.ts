import { getCollection } from "astro:content";

export interface PageMeta {
  id: string;
  route: string;
  title: string;
  description?: string;
  indexable: boolean;
}

/**
 * Sole consumer of the `pageMeta` content collection. Looks up by `route`,
 * since every caller has Astro.url.pathname. Returns `undefined` for an
 * unknown route; callers still render the page.
 */
export async function getPageMeta(route: string): Promise<PageMeta | undefined> {
  const entries = await getCollection("pageMeta");
  return entries.find((e) => e.data.route === route)?.data;
}

/** All entries, for the sitemap and the published-locale check. */
export async function getAllPageMeta(): Promise<PageMeta[]> {
  return (await getCollection("pageMeta")).map((e) => e.data);
}
