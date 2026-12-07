import { getEntry } from "astro:content";
import { localizedId, type Locale } from "@/i18n";
import type { ContactPage } from "./schema";

/**
 * Sole consumer of the `contact` content collection. Throws if the entry is
 * missing: the form can't render without its copy.
 */
export async function getContactPage(locale: Locale = "en"): Promise<ContactPage> {
  const id = localizedId("contact", locale);
  const entry = await getEntry("contact", id);
  if (!entry) {
    throw new Error(`getContactPage: the 'contact' content collection has no '${id}' entry`);
  }
  return entry.data;
}
