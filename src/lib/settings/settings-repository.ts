import { getEntry } from "astro:content";
import type { Settings } from "./schema";

/**
 * Sole consumer of the `settings` content collection. Throws if the single
 * entry is missing: every page needs it.
 */
async function getSettings(): Promise<Settings> {
  const entry = await getEntry("settings", "settings");
  if (!entry) {
    throw new Error("getSettings: the 'settings' content collection has no 'settings' entry");
  }
  return entry.data;
}

export interface SocialPreviewDefaults {
  siteName: string;
  socialImagePath: string;
  socialImageAlt: string;
}

/** The shared social-preview defaults (spec 003). */
export async function getSocialPreviewDefaults(): Promise<SocialPreviewDefaults> {
  const { siteName, socialImagePath, socialImageAlt } = await getSettings();
  return { siteName, socialImagePath, socialImageAlt };
}

export interface ContactSettings {
  contactEmail: string | undefined;
  contactFormPrivacyApproved: boolean;
}

/**
 * The team inbox shown as the mailto fallback, and the privacy-approval flag
 * read by the form gate (spec 005; spec 006 FR-GATE6-001).
 */
export async function getContactSettings(): Promise<ContactSettings> {
  const { contactEmail, contactFormPrivacyApproved } = await getSettings();
  return { contactEmail, contactFormPrivacyApproved };
}

/** From this many registrations up, a project card shows its count (FR-OPP-004). */
export async function getInterestThreshold(): Promise<number> {
  return (await getSettings()).interestThreshold;
}
