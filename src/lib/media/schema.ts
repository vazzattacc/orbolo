import { z } from "astro/zod";
import { action, localizedIds, photoRef, text } from "@/lib/shared/schemas";

/** Media kit (deck §6; specs/006-site-restructure/data-model.md §2). */
export const mediaPageSchema = z.object({
  id: localizedIds("media"),
  headline: text,
  /** Split around the linked words, so no markup lives in JSON. */
  body: z.object({ before: text, link: action, after: text }),
  introLabel: text,
  intro: text,
  /** One link per file, only once the file exists (FR-MEDIA-001). Empty for now. */
  downloads: z
    .array(z.object({ id: text, label: text, href: z.string().startsWith("/") }))
    .default([]),
  photo: photoRef,
});

export type MediaPage = z.infer<typeof mediaPageSchema>;
