import { getCollection } from "astro:content";
import type { Locale } from "@/i18n";
import { byOrder } from "@/lib/shared/sort";
import type { Project } from "./schema";

/** Sole consumer of the `projects` collection, in order. */
export async function getProjects(locale: Locale = "en"): Promise<Project[]> {
  const entries = await getCollection("projects");
  return entries
    .filter((entry) => entry.data.locale === locale)
    .map((entry) => entry.data)
    .sort(byOrder);
}
