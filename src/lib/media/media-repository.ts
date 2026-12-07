import { getEntry } from "astro:content";
import { localizedId, type Locale } from "@/i18n";
import type { MediaPage } from "./schema";

/** Sole consumer of the `media` content collection. Throws if the entry is missing: the page can't render without its copy. */
export async function getMediaPage(locale: Locale = "en"): Promise<MediaPage> {
  const id = localizedId("media", locale);
  const entry = await getEntry("media", id);
  if (!entry) {
    throw new Error(`getMediaPage: the 'media' content collection has no '${id}' entry`);
  }
  return entry.data;
}
