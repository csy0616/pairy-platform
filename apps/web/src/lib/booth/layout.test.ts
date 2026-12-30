import { describe, expect, it } from "vitest";
import { LAYOUTS, fitInside, layoutsOf, readLayout, stripLayout, turnOf, turned, type LayoutId } from "./layout";

describe("네컷 레이아웃", () => {
  it.each(Object.keys(LAYOUTS) as LayoutId[])("%s: 칸 수 · 비율이 맞고 종이 밖으로 나가지 않음", (id) => {
    const l = stripLayout(id);
    expect(l.cells).toHaveLength(LAYOUTS[id].cuts);
    for (const c of l.cells) {
      expect(c.w / c.h).toBeCloseTo(LAYOUTS[id].aspect, 5);
      expect(c.x + c.w).toBeLessThanOrEqual(l.width);
      expect(c.y + c.h).toBeLessThanOrEqual(l.footer.y + 0.001);
    }
    expect(l.footer.y + l.footer.h).toBeLessThanOrEqual(l.height + 1);
  });

  it("세로 · 가로를 바꿔도 컷 수가 유지되고, 없으면 네 컷", () => {
    expect(turned("t2", "wide")).toBe("w2");
    expect(turned("t6", "wide")).toBe("w4");
    expect(turned("s4", "tall")).toBe("t4");
    expect(turned("t1b", "wide")).toBe("w1b");
    expect(turned("w3", "wide")).toBe("w3");
    for (const t of ["tall", "wide"] as const) expect(layoutsOf(t).every((id) => turnOf(id) === t)).toBe(true);
  });

  it("예전 초안(컷 수)도 읽음", () => {
    expect([1, 2, 3, 4, "s4", "x", undefined].map(readLayout)).toEqual(["t1", "w2", "w3", "t4", "s4", "t4", "t4"]);
  });

  it("스토리 크기에 잘리지 않고 가운데로", () => {
    const r = fitInside(1200, 1600, { x: 90, y: 200, w: 900, h: 1500 });
    expect(r).toEqual({ x: 90, y: 350, w: 900, h: 1200 });
  });
});
