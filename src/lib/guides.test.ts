import { describe, expect, it } from "vite-plus/test";

import { GUIDES, findGuide, guidePath } from "./guides";

describe("seo guides", () => {
  it("has unique slugs, titles, and descriptions", () => {
    expect(new Set(GUIDES.map((guide) => guide.slug)).size).toBe(GUIDES.length);
    expect(new Set(GUIDES.map((guide) => guide.title)).size).toBe(GUIDES.length);
    expect(new Set(GUIDES.map((guide) => guide.description)).size).toBe(GUIDES.length);
  });

  it("links only to existing related guides", () => {
    for (const guide of GUIDES) {
      for (const slug of guide.related) {
        expect(findGuide(slug).slug).toBe(slug);
      }
      expect(guidePath(guide.slug)).toBe(`/guides/${guide.slug}/`);
    }
  });

  it("keeps enough unique content per guide", () => {
    for (const guide of GUIDES) {
      expect(guide.title.length).toBeGreaterThanOrEqual(40);
      expect(guide.title.length).toBeLessThanOrEqual(65);
      expect(guide.description.length).toBeGreaterThanOrEqual(120);
      expect(guide.description.length).toBeLessThanOrEqual(170);
      expect(guide.steps.length).toBeGreaterThanOrEqual(4);
      expect(guide.settings.length).toBeGreaterThanOrEqual(5);
      expect(guide.faq.length).toBeGreaterThanOrEqual(3);
    }
  });
});
