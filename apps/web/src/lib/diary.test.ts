import { describe, expect, it } from "vitest";
import { DIARY_ASPECT, FRAMES, autoPage, frameBox, isMonth, type FrameId } from "./diary";

let n = 0;
const id = () => `i${n++}`;
const pic = (w: number, h: number) => ({ id: id(), width: w, height: h });

describe("다이어리", () => {
  it.each(Object.keys(FRAMES) as FrameId[])("%s 틀: 사진 창이 틀 안에 있음", (f) => {
    for (const a of [0.4, 0.75, 1, 1.78]) {
      const { h, win } = frameBox(f, a);
      expect(win.x).toBeGreaterThan(0);
      expect(win.x + win.w).toBeLessThan(1);
      expect(win.y + win.h).toBeLessThan(h);
    }
  });
  it.each([1, 2, 3, 4, 7])("사진 %i장 자동 꾸미기: 최대 4장, 종이 밖으로 크게 나가지 않음", (count) => {
    const items = autoPage(Array.from({ length: count }, (_, i) => (i % 2 ? pic(1200, 2748) : pic(1200, 1600))), "2026-12", id);
    const photos = items.filter((i) => i.kind === "photo");
    expect(photos).toHaveLength(Math.min(count, 4));
    for (const p of photos) {
      const h = frameBox(p.frame, p.aspect).h * p.size * DIARY_ASPECT;
      expect(p.x - p.size / 2).toBeGreaterThan(-0.02);
      expect(p.x + p.size / 2).toBeLessThan(1.02);
      expect(p.y - h / 2).toBeGreaterThan(-0.02);
      expect(p.y + h / 2).toBeLessThan(1.02);
    }
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(items.at(-1)).toMatchObject({ kind: "text", text: "DEC" });
  });
  it("달 형식", () => {
    expect([isMonth("2026-12"), isMonth("2026-13"), isMonth("2026-1"), isMonth(null)]).toEqual([true, false, false, false]);
  });
});
