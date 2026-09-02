import { describe, expect, it } from "vitest";
import { computeVolgendeVerwachteDatum } from "./contract.js";

describe("computeVolgendeVerwachteDatum", () => {
  it("gebruikt de startdatum als er nog geen laatste bezoek is geweest", () => {
    const result = computeVolgendeVerwachteDatum(12, null, new Date("2026-01-01"));
    // 52 weken / 12 = interval van ~30 dagen
    expect(result.toISOString().slice(0, 10)).toBe("2026-01-31");
  });

  it("telt het interval op bij het laatste bezoek", () => {
    const result = computeVolgendeVerwachteDatum(4, new Date("2026-01-01"), new Date("2025-01-01"));
    // 365/4 ≈ 91 dagen
    expect(result.toISOString().slice(0, 10)).toBe("2026-04-02");
  });

  it("geeft een kortere interval voor hogere frequentie", () => {
    const laag = computeVolgendeVerwachteDatum(4, new Date("2026-01-01"), new Date("2025-01-01"));
    const hoog = computeVolgendeVerwachteDatum(52, new Date("2026-01-01"), new Date("2025-01-01"));
    expect(hoog.getTime()).toBeLessThan(laag.getTime());
  });
});
