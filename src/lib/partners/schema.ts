import { z } from "astro/zod";

/** A partner in the Home band and About logo row (FR-HOME-009). */
export const partnerSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  /** Shown after the name, e.g. "(member)". */
  qualifier: z.string().min(1).optional(),
  /** Absent until the logo file is supplied (FR-GEN6-005). */
  logo: z.object({ src: z.string().startsWith("/") }).optional(),
  order: z.number().int(),
  locale: z.enum(["en", "es"]).default("en"),
});

export type Partner = z.infer<typeof partnerSchema>;
