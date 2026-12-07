import { z } from "astro/zod";
import { action, closing, labelled, localizedIds, photoRef, text } from "@/lib/shared/schemas";

/** Capital (deck §2; specs/006-site-restructure/data-model.md §2). */
export const capitalPageSchema = z.object({
  id: localizedIds("capital"),
  hero: z.object({ headline: text, subline: text, cta: action, photo: photoRef }),
  problem: z.object({ body: text }),
  offer: z.object({ heading: text, stack: z.array(text).length(7), effort: text }),
  proof: z.object({ heading: text, body: text, photos: z.array(photoRef).default([]) }),
  promise: z.object({ heading: text, body: text }),
  land: z.object({ heading: text, body: text }),
  risks: z.object({ heading: text, cards: z.array(labelled).length(3) }),
  urgency: z.object({ heading: text, body: text }),
  closing,
});

export type CapitalPage = z.infer<typeof capitalPageSchema>;
