import { z } from "astro/zod";
import { photoRef } from "@/lib/shared/schemas";

/** Stable ids, used by the endpoint and in element ids (FR-OPP-003). */
export const PROJECT_IDS = [
  "remote-beekeeper",
  "buffalo",
  "native-forest",
  "education",
  "amazon-to-chaco",
] as const;

export const projectSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  projectId: z.enum(PROJECT_IDS),
  name: z.string().min(1),
  line: z.string().min(1),
  photo: photoRef.optional(),
  order: z.number().int(),
  locale: z.enum(["en", "es"]).default("en"),
});

export type Project = z.infer<typeof projectSchema>;
