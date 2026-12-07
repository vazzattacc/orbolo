import { z } from "astro/zod";
import { action, closing, internalHref, localizedIds, photoRef, text } from "@/lib/shared/schemas";

/** Markets (deck §3; specs/006-site-restructure/data-model.md §2). */
export const marketsPageSchema = z.object({
  id: localizedIds("markets"),
  hero: z.object({ headline: text, subline: text, cta: action, photo: photoRef }),
  products: z.object({
    heading: text,
    /** No tile links anywhere (FR-MKT-004). */
    tiles: z.array(z.object({ text, photo: photoRef.optional() })).length(5),
  }),
  possible: z.object({ heading: text, body: text }),
  why: z.object({ heading: text, body: text, photo: photoRef.optional() }),
  order: z.object({ heading: text, steps: z.array(text).length(4) }),
  closing: closing.extend({
    next: z.object({ text, label: text, href: internalHref }),
  }),
});

export type MarketsPage = z.infer<typeof marketsPageSchema>;
