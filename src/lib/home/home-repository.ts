import { getEntry } from "astro:content";
import { localizedId, type Locale } from "@/i18n";
import type { HomePage } from "./schema";

/** Sole consumer of the `home` content collection. Throws if the entry is missing: the page can't render without its copy. */
export async function getHomePage(locale: Locale = "en"): Promise<HomePage> {
  const id = localizedId("home", locale);
  const entry = await getEntry("home", id);
  if (!entry) {
    throw new Error(`getHomePage: the 'home' content collection has no '${id}' entry`);
  }
  return entry.data;
}
