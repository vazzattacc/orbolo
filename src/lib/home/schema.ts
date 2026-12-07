import { z } from "astro/zod";
import { action, closing, localizedIds, photoRef, text } from "@/lib/shared/schemas";

/** Home (deck §1; specs/006-site-restructure/data-model.md §2). */
export const homePageSchema = z.object({
  id: localizedIds("home"),
  hero: z.object({
    headline: text,
    subline: text,
    ctas: z.tuple([action, action]),
    photo: photoRef,
  }),
  story: z.object({
    heading: text,
    paragraphs: z.array(text).length(4),
    /** Between the paragraphs; each one optional (FR-GEN6-005). */
    photos: z.array(photoRef).max(3).default([]),
  }),
  capitalNature: z.object({
    heading: text,
    body: text,
    icons: z
      .array(z.object({ label: text, icon: z.string().startsWith("/").optional() }))
      .length(7),
  }),
  /** The cards section: a visually hidden heading (FR-HOME-005). */
  choose: z.object({ heading: text }),
  visit: z.object({
    heading: text,
    body: text,
    photos: z.array(photoRef).default([]),
    logo: z.object({ src: z.string().startsWith("/"), alt: text }).optional(),
    map: z.object({ src: z.string().startsWith("/"), alt: text }).optional(),
  }),
  closing,
  faq: z.object({
    heading: text,
    groups: z.object({ about: text, invest: text, buy: text, visit: text }),
  }),
});

export type HomePage = z.infer<typeof homePageSchema>;
