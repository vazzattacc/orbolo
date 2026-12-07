import { z } from "astro/zod";

export const FAQ_GROUPS = ["about", "invest", "buy", "visit"] as const;

/** One FAQ question (FR-HOME-006); group names live in the `home` entry. */
export const faqItemSchema = z.object({
  id: z.string().regex(/^[a-z]+-\d+(-es)?$/),
  group: z.enum(FAQ_GROUPS),
  order: z.number().int().min(0),
  question: z.string().min(1),
  answer: z.string().min(1),
  locale: z.enum(["en", "es"]).default("en"),
});

export type FaqItem = z.infer<typeof faqItemSchema>;
