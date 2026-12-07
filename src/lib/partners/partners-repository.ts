import { getCollection } from "astro:content";
import type { Locale } from "@/i18n";
import { byOrder } from "@/lib/shared/sort";
import type { Partner } from "./schema";

/** Sole consumer of the `partners` collection, in order. */
export async function getPartners(locale: Locale = "en"): Promise<Partner[]> {
  const entries = await getCollection("partners");
  return entries
    .filter((entry) => entry.data.locale === locale)
    .map((entry) => entry.data)
    .sort(byOrder);
}
