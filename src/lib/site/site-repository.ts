import { getEntry } from "astro:content";
import { localizedId, type Locale } from "@/i18n";
import type { Site } from "./schema";

/** Sole consumer of the `site` content collection. Throws if the entry is missing: the page can't render without its copy. */
export async function getSite(locale: Locale = "en"): Promise<Site> {
  const id = localizedId("site", locale);
  const entry = await getEntry("site", id);
  if (!entry) {
    throw new Error(`getSite: the 'site' content collection has no '${id}' entry`);
  }
  return entry.data;
}
