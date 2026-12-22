import { existsSync, readdirSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { STICKER_GROUPS, recentStickers, rememberSticker } from "./stickers";

const dir = new URL("../../public/stickers/", import.meta.url);
const ids = STICKER_GROUPS.flatMap((g) => g.items.map((s) => s.id));

describe("스티커", () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) });
  });
  it("한 스티커는 한 테마에만 있음", () => expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]));
  it("목록과 그림 파일이 서로 빠짐없이 맞음", () => {
    expect(ids.filter((id) => !existsSync(new URL(`${id}.webp`, dir)))).toEqual([]);
    expect(readdirSync(dir).map((f) => f.replace(".webp", "")).filter((id) => !ids.includes(id) && id !== "glitter-tile")).toEqual([]);
  });
  it("테마 대표 그림은 그 테마 안에 있음", () => STICKER_GROUPS.forEach((g) => expect(g.items.map((s) => s.id)).toContain(g.cover)));
  it("최근 스티커: 새로 쓴 것이 앞, 겹치지 않고 15개까지, 없는 스티커는 무시", () => {
    ids.slice(0, 20).forEach(rememberSticker);
    rememberSticker(ids[10]);
    rememberSticker("nothing");
    const r = recentStickers();
    expect([r[0], r.length <= 15, new Set(r).size === r.length, r.includes("nothing")]).toEqual([ids[10], true, true, false]);
  });
});
