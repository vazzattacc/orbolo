import { describe, expect, it } from "vitest";
import { getFaqGroups } from "../../src/lib/faq/faq-repository";
import { faqJsonLd, faqJsonLdScript } from "../../src/lib/faq/faq-jsonld";

// specs/006-site-restructure FR-HOME-007, SC-010
describe("faqJsonLd", () => {
  it("lists every question in deck order with its answer, character for character", async () => {
    const groups = await getFaqGroups();
    const data = faqJsonLd(groups);
    expect(data["@context"]).toBe("https://schema.org");
    expect(data["@type"]).toBe("FAQPage");
    const items = groups.flatMap((g) => g.items);
    expect(data.mainEntity).toHaveLength(15);
    data.mainEntity.forEach((entity, i) => {
      expect(entity).toEqual({
        "@type": "Question",
        name: items[i].question,
        acceptedAnswer: { "@type": "Answer", text: items[i].answer },
      });
    });
  });

  it("can't close its script element early", () => {
    const script = faqJsonLdScript([
      { id: "about", items: [{ id: "about-0", question: "</script>?", answer: "<b>" }] },
    ]);
    expect(script).not.toContain("</script>");
    expect(JSON.parse(script).mainEntity[0].name).toBe("</script>?");
  });
});
