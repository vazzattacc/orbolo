import { describe, expect, it } from "vitest";
import { PREVIEW_CONTACT_EMAIL, resolveFormGate, type GateInput } from "../../src/lib/forms/gate";

// specs/006-site-restructure FR-GATE6-001/002. Replaces contact-gate.test.ts:
// the forms are always shown; the gate only decides whether they send.
const base: GateInput = {
  endpoint: "https://api.orbolo.com/forms",
  isDev: false,
  preview: false,
  privacyApproved: true,
  contactEmail: "team@orbolo.com",
};

describe("resolveFormGate", () => {
  it("sends only with an endpoint and the privacy approval", () => {
    expect(resolveFormGate(base)).toEqual({
      sends: true,
      endpoint: base.endpoint,
      contactEmail: "team@orbolo.com",
    });
    expect(resolveFormGate({ ...base, endpoint: undefined })).toEqual({ sends: false });
    expect(resolveFormGate({ ...base, endpoint: "" })).toEqual({ sends: false });
    expect(resolveFormGate({ ...base, privacyApproved: false })).toEqual({ sends: false });
  });

  it("does not need the team email: it is passed through as given", () => {
    expect(resolveFormGate({ ...base, contactEmail: undefined })).toEqual({
      sends: true,
      endpoint: base.endpoint,
      contactEmail: undefined,
    });
  });

  it("waives the approval for the dev preview only, with a reserved address", () => {
    const dev = {
      ...base,
      privacyApproved: false,
      contactEmail: undefined,
      isDev: true,
      preview: true,
    };
    expect(resolveFormGate(dev)).toEqual({
      sends: true,
      endpoint: base.endpoint,
      contactEmail: PREVIEW_CONTACT_EMAIL,
    });
    expect(resolveFormGate({ ...dev, isDev: false })).toEqual({ sends: false });
    expect(resolveFormGate({ ...dev, preview: false })).toEqual({ sends: false });
    expect(resolveFormGate({ ...dev, endpoint: undefined })).toEqual({ sends: false });
  });
});
