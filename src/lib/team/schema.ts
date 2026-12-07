import { z } from "astro/zod";
import { photoRef } from "@/lib/shared/schemas";

/** A team member (FR-ABOUT-003): role and photo only once supplied. */
export const teamMemberSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  role: z.string().min(1).optional(),
  photo: photoRef.optional(),
  order: z.number().int(),
  locale: z.enum(["en", "es"]).default("en"),
});

export type TeamMember = z.infer<typeof teamMemberSchema>;
