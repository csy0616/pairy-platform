import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STICKER_GROUPS } from "./stickers";
import { DIARY_ASPECT, FRAMES, FRAME_TRAY, LAYOUTS, PAPERS, TAPES, flipped, frameOf, isMonth, isPaper, paperPhoto, slotColor, layoutItems, nextSlot, putPhoto, readItem, type FrameId, type PhotoItem } from "./diary";

let n = 0;
const id = () => `i${n++}`;
const file = (p: string) => existsSync(new URL(`../../public/${p}`, import.meta.url));

describe("다이어리", () => {
  it.each(Object.keys(FRAMES) as (keyof typeof FRAMES)[])("%s 틀: 그림이 있고 사진 자리가 틀 안", (f) => {
    expect(file(`frames/${f}.webp`)).toBe(true);
    for (const [x, y, w, h] of FRAMES[f].wins) expect([x > 0, y > 0, x + w < 1, y + h < 1]).toEqual([true, true, true, true]);
  });
  it("테이프 그림이 있음", () => Object.keys(TAPES).forEach((t) => expect(file(`tapes/${t}.webp`)).toBe(true)));
  it("인화 사진은 원본 비율을 지킴", () => {
    const f = frameOf("print", 0.437);
    const [, , w, h] = f.wins[0];
    expect((w / h) * f.aspect).toBeCloseTo(0.437, 5);
  });
  it.each(Object.keys(LAYOUTS))("%s 레이아웃: 빈 틀이 종이 안에 있고 스티커가 실제로 있음", (l) => {
    const stickers = STICKER_GROUPS.flatMap((g) => g.items.map((s) => s.id));
    const items = layoutItems(l, id);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    for (const i of items) {
      if (i.kind === "sticker") expect(stickers).toContain(i.sticker);
      if (i.kind !== "photo") continue;
      const h = (i.size / frameOf(i.frame).aspect) * DIARY_ASPECT;
      expect(i.photos.every((p) => p === null)).toBe(true);
      expect(i.x - i.size / 2).toBeGreaterThan(0);
      expect(i.x + i.size / 2).toBeLessThan(1);
      expect(i.y - h / 2).toBeGreaterThan(0);
      expect(i.y + h / 2).toBeLessThan(1);
    }
  });
  it("사진 넣기: 앞 빈칸부터 차례로, 고른 칸이 있으면 거기에, 다 차면 null", () => {
    let items = layoutItems("strip", id);
    for (let k = 0; k < 5; k++) items = putPhoto(items, `p${k}`)!.items;
    const photos = items.filter((i) => i.kind === "photo");
    expect(photos.map((p) => p.photos)).toEqual([["p0", "p1", "p2"], ["p3"], ["p4"]]);
    expect(putPhoto(items, "x")).toBeNull();
    expect(putPhoto(items, "x", { id: photos[0].id, slot: 1 })!.items.filter((i) => i.kind === "photo")[0].photos).toEqual(["p0", "x", "p2"]);
    expect(nextSlot(photos[0], 2)).toBe(2);
  });
  it("가로 · 세로 짝과 고르는 틀", () => {
    expect([flipped("polaroid_w"), flipped("stamp_t"), flipped("cam_s"), flipped("print")]).toEqual(["polaroid_t", "stamp_w", null, null]);
    expect(FRAME_TRAY.every((f) => f in FRAMES)).toBe(true);
  });
  it("처음 만든 틀로 저장한 사진도 열림", () => {
    const old = { id: "a", kind: "photo", photo_id: "p", aspect: 1, frame: "polaroid", caption: "", x: 0, y: 0, size: 1, rotation: 0 };
    expect(readItem(old)).toMatchObject({ frame: "polaroid_w" satisfies FrameId, photos: ["p"] } satisfies Partial<PhotoItem>);
  });
  it("배경: 그림이 있고, 내 사진도 배경이 됨", () => {
    for (const [p, v] of Object.entries(PAPERS)) if ("image" in v) expect(file(`backgrounds/${p}.webp`)).toBe(true);
    const mine = "photo:aaaaaaaa-0000-4000-8000-000000000001";
    expect(isPaper(mine) && [paperPhoto(mine), slotColor(mine)]).toEqual([mine.slice(6), "#FFFFFF"]);
    expect([isPaper("photo:"), isPaper('photo:a")'), isPaper("denim"), paperPhoto("plaid")]).toEqual([false, false, false, null]);
  });
  it("달 형식", () => expect([isMonth("2026-12"), isMonth("2026-13"), isMonth("2026-1"), isMonth(null)]).toEqual([true, false, false, false]));
});
