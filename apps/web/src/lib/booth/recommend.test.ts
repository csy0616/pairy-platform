import { describe, expect, it } from "vitest";
import { LENSES } from "./lens";
import { CHEEKS_COLORS, TONES as LOOK_TONES } from "./makeup";
import { CONCEPT_IDS, FILTERS_FOR, recommend, skinHue, type Base } from "./recommend";
import { TONES } from "./tone";

describe("추천", () => {
  it("모든 콘셉트가 있는 색과 필터만 가리킴", () => {
    for (const base of ["cool", "warm"] as Base[])
      for (const id of CONCEPT_IDS) {
        const { makeup, filter } = recommend(base, id);
        expect(LOOK_TONES[makeup.tone]).toBeDefined();
        expect(CHEEKS_COLORS[makeup.cheek].rgb).toBeTruthy();
        expect(LENSES[makeup.iris]).toBeDefined();
        expect(TONES[filter]).toBeDefined();
        expect(FILTERS_FOR[base]).toContain(filter);
      }
  });
  it("노란 피부일수록 각도가 큼", () => {
    expect(skinHue([226, 184, 176])).toBeLessThan(45);
    expect(skinHue([226, 188, 146])).toBeGreaterThan(58);
  });
});
