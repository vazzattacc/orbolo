import { z } from "astro/zod";
import { action, closing, localizedIds, photoRef, text } from "@/lib/shared/schemas";

/** A "Bring something" line; `name` is the button's accessible name when the same label repeats (FR-A11Y6-007). */
const line = z.object({ text, action, name: text.optional() });

/** Opportunities (deck §4; specs/006-site-restructure/data-model.md §2). */
export const opportunitiesPageSchema = z.object({
  id: localizedIds("opportunities"),
  hero: z.object({ headline: text, subline: text, cta: action, photo: photoRef }),
  steps: z.object({ heading: text, items: z.array(text).length(3) }),
  roadmap: z.object({
    heading: text,
    button: z.object({
      label: text,
      /** The button's accessible name; contains {project} and starts with `label` (FR-A11Y6-007). */
      name: text.includes("{project}"),
      note: text,
      first: text,
      /** Contains {n}; chosen by Vaz 2026-11-25 (OQ-006-O1). */
      count: text.includes("{n}"),
    }),
    moreLabel: text,
    more: z.array(text).length(4),
  }),
  early: z.object({ heading: text, stack: z.array(text).length(4), price: text }),
  proof: z.object({ heading: text, body: text, photo: photoRef.optional() }),
  gatherings: z.object({
    heading: text,
    body: text,
    photo: photoRef.optional(),
    cta: z.object({ label: text }),
  }),
  join: z.object({
    heading: text,
    partner: line,
    skills: line,
    idea: z.object({ text, label: text }),
    introduce: line,
  }),
  closing,
});

export type OpportunitiesPage = z.infer<typeof opportunitiesPageSchema>;
