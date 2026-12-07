import { getCollection } from "astro:content";
import type { Locale } from "@/i18n";
import { FAQ_GROUPS, type FaqItem } from "./schema";

export type FaqGroupId = (typeof FAQ_GROUPS)[number];
export interface FaqGroup {
  id: FaqGroupId;
  items: Array<Pick<FaqItem, "id" | "question" | "answer">>;
}

/** Sole consumer of the `faq` collection: the four groups in deck order (FR-HOME-006). */
export async function getFaqGroups(locale: Locale = "en"): Promise<FaqGroup[]> {
  const items = (await getCollection("faq"))
    .map((entry) => entry.data)
    .filter((item) => item.locale === locale);
  return FAQ_GROUPS.map((id) => ({
    id,
    items: items
      .filter((item) => item.group === id)
      .sort((a, b) => a.order - b.order)
      .map(({ id: itemId, question, answer }) => ({ id: itemId, question, answer })),
  }));
}
