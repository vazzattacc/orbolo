import { getEntry } from "astro:content";
import { localizedId, type Locale } from "@/i18n";
import type { CapitalPage } from "./schema";

/** Sole consumer of the `capital` content collection. Throws if the entry is missing: the page can't render without its copy. */
export async function getCapitalPage(locale: Locale = "en"): Promise<CapitalPage> {
  const id = localizedId("capital", locale);
  const entry = await getEntry("capital", id);
  if (!entry) {
    throw new Error(`getCapitalPage: the 'capital' content collection has no '${id}' entry`);
  }
  return entry.data;
}
