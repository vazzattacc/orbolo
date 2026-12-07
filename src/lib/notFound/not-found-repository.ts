import { getEntry } from "astro:content";
import type { NotFoundContent } from "./schema";

/**
 * Sole consumer of the `notFound` content collection. Throws if the single
 * entry is missing: the 404 page cannot render without it.
 */
export async function getNotFoundContent(): Promise<NotFoundContent> {
  const entry = await getEntry("notFound", "notFound");
  if (!entry) {
    throw new Error(
      "getNotFoundContent: the 'notFound' content collection has no 'notFound' entry",
    );
  }
  return entry.data;
}
