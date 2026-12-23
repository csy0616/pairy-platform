import { existsSync, readdirSync } from "node:fs";
import { isSticker } from "./stickers";
import { describe, expect, it } from "vitest";
import { BOARD_ASPECT, FRAMES, FRAME_TRAY, LAYOUT_IDS, PAPERS, SET_IDS, TAPES, dayReceipt, daysBetween, fillPhotos, flipped, frameOf, isFree, isPaper, layoutItems, leavesBetween, paperPhoto, photoIds, putPhoto, readItem, slotAt, slotColor, winAspect } from "./diary";

let n = 0;
const id = () => `i${n++}`;
const dir = (p: string) => new URL(`../../public/${p}`, import.meta.url);
const file = (p: string) => existsSync(dir(p));

describe("다이어리", () => {
  it("틀 목록과 그림 파일이 빠짐없이 맞고, 사진 자리가 틀 안", () => {
    expect(readdirSync(dir("frames/")).map((f) => f.replace(".webp", "")).sort()).toEqual(Object.keys(FRAMES).sort());
    for (const f of Object.values(FRAMES)) for (const [x, y, w, h] of f.wins) expect([x > 0, y > 0, x + w < 1, y + h < 1]).toEqual([true, true, true, true]);
    for (const f of FRAME_TRAY.flatMap((g) => g.ids)) expect(isFree(f) || f in FRAMES).toBe(true);
  });
  it("테이프 · 배경 그림이 있고, 내 사진도 배경이 됨", () => {
    for (const t of Object.keys(TAPES)) expect(file(`tapes/${t}.webp`)).toBe(true);
    for (const [p, v] of Object.entries(PAPERS)) if ("image" in v) expect(file(`backgrounds/${p}.webp`)).toBe(true);
    const mine = "photo:aaaaaaaa-0000-4000-8000-000000000001";
    expect(isPaper(mine) && [paperPhoto(mine), slotColor(mine)]).toEqual([mine.slice(6), "#FFFFFF"]);
    expect([isPaper("photo:"), isPaper('photo:a")'), isPaper("denim")]).toEqual([false, false, false]);
  });
  it.each(["photo", "print"])("%s 는 고른 비율을 지킴", (f) => expect(winAspect(frameOf(f, 0.437), 0)).toBeCloseTo(0.437, 5));
  it.each(LAYOUT_IDS)("%s 배치: 빈 틀이 종이 안에 있음", (l) => {
    for (const i of layoutItems(l, id)) {
      if (i.kind !== "photo") throw new Error();
      const h = (i.size / frameOf(i.frame, i.aspect).aspect) * BOARD_ASPECT;
      expect(i.photos.every((p) => p === null)).toBe(true);
      expect([i.x - i.size / 2 > 0, i.x + i.size / 2 < 1, i.y - h / 2 > 0, i.y + h / 2 < 1]).toEqual([true, true, true, true]);
    }
  });
  it.each(SET_IDS)("%s 세트: 스티커와 테이프 그림이 있고, 가운데가 종이 안. 사진 칸이 있고 모두 세트 표시", (l) => {
    const items = layoutItems(l, id);
    expect(items.some((i) => i.kind === "photo")).toBe(true);
    for (const i of items) {
      if (i.kind === "sticker") expect([i.sticker, isSticker(i.sticker)]).toEqual([i.sticker, true]);
      if (i.kind === "tape") expect(i.tape in TAPES).toBe(true);
      expect([i.set, i.x >= 0 && i.x <= 1, i.y >= 0 && i.y <= 1, i.rotation >= 0]).toEqual([true, true, true, true]);
    }
  });
  it("사진 넣기: 빈칸을 앞에서부터 채우고 남은 것을 돌려줌. 칸을 고르면 거기에", () => {
    const { items, left } = fillPhotos(layoutItems("three", id), ["a", "b", "c", "d"]);
    expect([photoIds({ paper: "white", items }), left]).toEqual([["a", "b", "c"], ["d"]]);
    expect(photoIds({ paper: "photo:z", items: putPhoto(items, { id: items[1].id, slot: 0 }, "x") })).toEqual(["z", "a", "x", "c"]);
  });
  it("누른 자리로 칸 찾기", () => expect([slotAt(FRAMES.web_s, 0.5, 0.4), slotAt(FRAMES.web_s, 0.12, 0.8), slotAt(FRAMES.web_s, 0.9, 0.99)]).toEqual([0, 1, 4]));
  it("가로 · 세로 짝", () => expect([flipped("polaroid_w"), flipped("stamp_t"), flipped("heart_s"), flipped("print")]).toEqual(["polaroid_t", "stamp_w", null, null]));
  it("예전에 저장한 사진도 열림", () => {
    const at = { id: "a", x: 0, y: 0, size: 1, rotation: 0, kind: "photo", aspect: 1 };
    expect(readItem({ ...at, photo_id: "p", frame: "polaroid" })).toMatchObject({ frame: "polaroid_t", caption: "", photos: [{ id: "p", z: 1 }] });
    expect(readItem({ ...at, photos: ["q", null, null], frame: "album_t" })).toMatchObject({ frame: "polaroid_t", photos: [{ id: "q" }] });
  });
  it("넘어가는 종이: 하루에 한 장, 멀면 14장까지", () => {
    expect(leavesBetween("2026-12-20", "2026-12-22")).toEqual(["2026-12-20", "2026-12-21"]);
    expect(leavesBetween("2026-12-22", "2026-12-20")).toEqual(["2026-12-22", "2026-12-21"]);
    const far = leavesBetween("2026-01-01", "2026-12-22");
    expect([far.length, far[0], new Set(far).size]).toEqual([14, "2026-01-01", 14]);
    expect(daysBetween("2026-02-28", "2026-03-01")).toBe(1);
  });
  it("그날 영수증 합계", () => expect(dayReceipt({ day: "2026-12-22", steps: 6000, goal: 5000, meets: 2, new_friends: 1 }).receipt.points).toBe(6000 + 200 + 300 + 1000));
});
