import { getCollection } from "astro:content";
import type { Locale } from "@/i18n";
import { byOrder } from "@/lib/shared/sort";
import type { ChoiceCardEntry } from "./schema";

export type ChoiceCard = ChoiceCardEntry;

/**
 * Sole consumer of the `choices` collection (the Home cards). ChoiceCard and
 * ChoiceGrid import only this function, never `astro:content` or the JSON
 * (spec 001 R4 kept), so the loader can be swapped without touching them.
 */
export async function getChoiceCards(locale: Locale = "en"): Promise<ChoiceCard[]> {
  const entries = await getCollection("choices");
  return entries
    .filter((entry) => entry.data.locale === locale)
    .map((entry) => entry.data)
    .sort(byOrder);
}
