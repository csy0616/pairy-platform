import { describe, expect, it } from "vitest";
import { CUT_ASPECT, fitInside, stripLayout, type CutCount } from "./layout";

describe("네컷 레이아웃", () => {
  it.each([1, 2, 3, 4] as CutCount[])("%i컷: 칸 수 · 비율이 맞고 종이 밖으로 나가지 않음", (cuts) => {
    const l = stripLayout(cuts);
    expect(l.cells).toHaveLength(cuts);
    for (const c of l.cells) {
      expect(c.w / c.h).toBeCloseTo(CUT_ASPECT[cuts], 5);
      expect(c.x + c.w).toBeLessThanOrEqual(l.width);
      expect(c.y + c.h).toBeLessThanOrEqual(l.footer.y + 0.001);
    }
    expect(l.footer.y + l.footer.h).toBeLessThanOrEqual(l.height + 1);
  });

  it("스토리 크기에 잘리지 않고 가운데로", () => {
    const r = fitInside(1200, 1600, { x: 90, y: 200, w: 900, h: 1500 });
    expect(r).toEqual({ x: 90, y: 350, w: 900, h: 1200 });
  });
});
