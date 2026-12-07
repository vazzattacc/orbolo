import { z } from "astro/zod";

/**
 * Title and description per page. Titles are exactly the deck's
 * `pageMeta/<page>.title` (FR-SEO6-001); titles the deck lacks are approved
 * candidates (contracts/candidate-copy.md). `canonicalUrl` is computed from
 * `route` + Astro's `site`, never stored (spec 003 R8).
 */
export const pageMetaSchema = z.object({
  id: z.string().regex(/^[a-z][a-zA-Z0-9]*$/, "id must be a lowercase-leading camelCase slug"),
  route: z.string().startsWith("/", "route must be an internal path"),
  title: z.string().min(1),
  // FR-SEO6-002: 40–220 characters. Only the 404 page has none.
  description: z
    .string()
    .min(40, "description looks too short to be a real meta description")
    .max(220)
    .optional(),
  indexable: z.boolean(),
});

export type PageMeta = z.infer<typeof pageMetaSchema>;
