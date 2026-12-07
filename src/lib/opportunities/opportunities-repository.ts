import { getEntry } from "astro:content";
import { localizedId, type Locale } from "@/i18n";
import type { OpportunitiesPage } from "./schema";

/** Sole consumer of the `opportunities` content collection. Throws if the entry is missing: the page can't render without its copy. */
export async function getOpportunitiesPage(locale: Locale = "en"): Promise<OpportunitiesPage> {
  const id = localizedId("opportunities", locale);
  const entry = await getEntry("opportunities", id);
  if (!entry) {
    throw new Error(
      `getOpportunitiesPage: the 'opportunities' content collection has no '${id}' entry`,
    );
  }
  return entry.data;
}
