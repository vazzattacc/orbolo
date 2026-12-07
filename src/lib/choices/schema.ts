import { z } from "astro/zod";
import { photoRef } from "@/lib/shared/schemas";

/**
 * The three Home cards (FR-HOME-003), replacing spec 001's path cards.
 * Malformed content fails the build (001 FR-023 kept).
 */
export const choiceCardSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "id must be a lowercase, URL-safe slug"),
  /** The question, shown as the card title. */
  title: z.string().min(1),
  body: z.string().min(1),
  /** The destination page's name, shown as the link label. */
  linkLabel: z.string().min(1),
  destination: z.string().startsWith("/", "destination must be an internal route"),
  photo: photoRef.extend({ alt: z.string().min(1) }),
  order: z.number().optional(),
  locale: z.enum(["en", "es"]).default("en"),
});

export type ChoiceCardEntry = z.infer<typeof choiceCardSchema>;
