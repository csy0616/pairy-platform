import { describe, expect, it } from "vitest";
import { ID_SIZES, idSheet, type IdSize } from "./id-layout";

describe("증명사진 인화지", () => {
  it.each(Object.keys(ID_SIZES) as IdSize[])("%s: 8장이 겹치지 않고 종이 안에 실제 크기로", (size) => {
    const s = idSheet(size);
    expect(s.cells).toHaveLength(8);
    for (const c of s.cells) {
      expect(c.w / s.mm).toBeCloseTo(ID_SIZES[size].w, 5);
      expect(c.x).toBeGreaterThanOrEqual(0);
      expect(c.x + c.w).toBeLessThanOrEqual(s.width);
      expect(c.y + c.h).toBeLessThanOrEqual(s.height);
    }
    expect(s.cells[1].x).toBeGreaterThan(s.cells[0].x + s.cells[0].w);
    expect(s.cells[4].y).toBeGreaterThan(s.cells[0].y + s.cells[0].h);
  });
});
