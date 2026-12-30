import { describe, expect, it } from "vitest";
import { TONES, TONE_IDS, curveOf, mapOf, toneOf, type Recipe } from "./tone";

const recipes = TONE_IDS.flatMap((id) => ("mix" in TONES[id] ? [[id, TONES[id].mix as Recipe] as const] : []));

describe("필터", () => {
  it("밝기 순서가 뒤집히지 않음", () => {
    for (const [id, m] of recipes) {
      const c = curveOf(m);
      for (let i = 1; i < 256; i++) expect(c[i], `${id} ${i}`).toBeGreaterThanOrEqual(c[i - 1] - 1e-4);
    }
  });
  it("값이 없으면 원본 그대로", () => {
    const [r, g, b] = mapOf({})(200, 120, 40);
    expect(Math.round(r)).toBe(200);
    expect(Math.round(g)).toBe(120);
    expect(Math.round(b)).toBe(40);
  });
  it("차가운 필터는 파랗게, 따뜻한 필터는 노랗게", () => {
    const gray = (m: Recipe) => mapOf(m)(150, 150, 150);
    const [r1, , b1] = gray(TONES.denim.mix);
    const [r2, , b2] = gray(TONES.honey.mix);
    expect(b1 - r1).toBeGreaterThan(20);
    expect(r2 - b2).toBeGreaterThan(8);
  });
  it("예전 이름으로 저장한 필터도 열림", () => {
    expect(toneOf("coollight")).toBe("soda");
    expect(toneOf("soft")).toBe("soft");
    expect(toneOf("없는것")).toBe("none");
  });
});
