import { getEntry } from "astro:content";
import { localizedId, type Locale } from "@/i18n";
import type { AboutPage } from "./schema";

/** Sole consumer of the `about` content collection. Throws if the entry is missing: the page can't render without its copy. */
export async function getAboutPage(locale: Locale = "en"): Promise<AboutPage> {
  const id = localizedId("about", locale);
  const entry = await getEntry("about", id);
  if (!entry) {
    throw new Error(`getAboutPage: the 'about' content collection has no '${id}' entry`);
  }
  return entry.data;
}
