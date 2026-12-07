import { z } from "astro/zod";

/**
 * Site-wide settings, single entry. Social-preview defaults from spec 003;
 * contact fields from spec 005; the "I'm in" threshold from spec 006
 * (FR-OPP-004). The contracting-entity line was retired by spec 006.
 */
export const settingsSchema = z.object({
  id: z.literal("settings"),
  siteName: z.string().min(1),
  socialImagePath: z.string().startsWith("/", "socialImagePath must be a root-relative path"),
  socialImageAlt: z.string().min(1),
  // specs/005-contact-form/data-model.md §3. Shared by both languages.
  // contactEmail stays absent until Orbolo names the team inbox (OQ-C1).
  // contactFormPrivacyApproved is the record of Vaz/counsel approving the
  // form's privacy wording (FR-LEG5-002); it is one of the two conditions of
  // the publishing gate (FR-GATE-001). Never set it to true without that approval.
  contactEmail: z.email().optional(),
  contactFormPrivacyApproved: z.boolean(),
  // specs/006-site-restructure FR-OPP-004: a project card shows its count from here up.
  interestThreshold: z.number().int().min(1),
});

export type Settings = z.infer<typeof settingsSchema>;
