import { z } from "astro/zod";
import { closing, internalHref, localizedIds, photoRef, text } from "@/lib/shared/schemas";

const chapter = z.object({ heading: text, body: text, photo: photoRef.optional() });

/** About (deck §5; specs/006-site-restructure/data-model.md §2). */
export const aboutPageSchema = z.object({
  id: localizedIds("about"),
  hero: z.object({ headline: text, subline: text, photo: photoRef }),
  ch1: chapter,
  ch2: chapter.extend({ quote: z.object({ text, attribution: text }) }),
  ch3: chapter.extend({ amazon: text }),
  ch4: chapter,
  pillars: z.object({
    heading: text,
    intro: text,
    /** Capital, Production, Markets, Education – in that order (FR-ABOUT-002). */
    parts: z.array(z.object({ label: text, href: internalHref })).length(4),
  }),
  principles: z.object({ heading: text, body: text }),
  team: z.object({ heading: text, intro: text }),
  partners: z.object({ heading: text, body: text }),
  glossary: z.object({
    heading: text,
    items: z.array(z.object({ term: text, definition: text })).length(6),
  }),
  closing,
});

export type AboutPage = z.infer<typeof aboutPageSchema>;
