import { describe, expect, it } from "vitest";
import {
  getContactSettings,
  getInterestThreshold,
  getSocialPreviewDefaults,
} from "../../src/lib/settings/settings-repository";
import { settingsSchema } from "../../src/lib/settings/schema";

describe("settings repository", () => {
  it("has no team email yet and no privacy approval (OQ-006-C2, OQ-006-L1 open)", async () => {
    expect(await getContactSettings()).toEqual({
      contactEmail: undefined,
      contactFormPrivacyApproved: false,
    });
  });

  it("shows a project's count from 10 registrations (FR-OPP-004)", async () => {
    expect(await getInterestThreshold()).toBe(10);
  });

  it("keeps the social-preview defaults", async () => {
    expect((await getSocialPreviewDefaults()).siteName).toBe("Orbolo");
  });
});

describe("settingsSchema", () => {
  const valid = {
    id: "settings",
    siteName: "Orbolo",
    socialImagePath: "/images/social/og-default.png",
    socialImageAlt: "The Orbolo wordmark.",
    contactFormPrivacyApproved: false,
    interestThreshold: 10,
  };

  it("accepts an entry without contactEmail", () => {
    expect(settingsSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts a real address and rejects a malformed one", () => {
    expect(settingsSchema.safeParse({ ...valid, contactEmail: "team@orbolo.com" }).success).toBe(
      true,
    );
    expect(settingsSchema.safeParse({ ...valid, contactEmail: "team-at-orbolo" }).success).toBe(
      false,
    );
  });

  it("requires the privacy flag and a positive whole threshold", () => {
    const withoutFlag: Partial<typeof valid> = { ...valid };
    delete withoutFlag.contactFormPrivacyApproved;
    expect(settingsSchema.safeParse(withoutFlag).success).toBe(false);
    expect(settingsSchema.safeParse({ ...valid, interestThreshold: 0 }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...valid, interestThreshold: 2.5 }).success).toBe(false);
  });
});
