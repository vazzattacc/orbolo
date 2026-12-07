import { getCollection } from "astro:content";
import type { Locale } from "@/i18n";
import { byOrder } from "@/lib/shared/sort";
import type { TeamMember } from "./schema";

/** Sole consumer of the `team` collection, in order. */
export async function getTeam(locale: Locale = "en"): Promise<TeamMember[]> {
  const entries = await getCollection("team");
  return entries
    .filter((entry) => entry.data.locale === locale)
    .map((entry) => entry.data)
    .sort(byOrder);
}
