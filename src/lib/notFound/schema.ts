import { z } from "astro/zod";
import { photoRef, text } from "@/lib/shared/schemas";

/** The 404 page (deck §6, FR-404-6-001). English only, single entry. */
export const notFoundContentSchema = z.object({
  id: z.literal("notFound"),
  headline: text,
  body: text,
  cta: z.object({ label: text }),
  photo: photoRef,
});

export type NotFoundContent = z.infer<typeof notFoundContentSchema>;
