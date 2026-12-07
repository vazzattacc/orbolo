import { getEntry } from "astro:content";
import { localizedId, type Locale } from "@/i18n";
import type { MarketsPage } from "./schema";

/** Sole consumer of the `markets` content collection. Throws if the entry is missing: the page can't render without its copy. */
export async function getMarketsPage(locale: Locale = "en"): Promise<MarketsPage> {
  const id = localizedId("markets", locale);
  const entry = await getEntry("markets", id);
  if (!entry) {
    throw new Error(`getMarketsPage: the 'markets' content collection has no '${id}' entry`);
  }
  return entry.data;
}
