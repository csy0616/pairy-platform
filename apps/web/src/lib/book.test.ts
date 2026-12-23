import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COVERS, COVER_EDGE, DEFAULT_BOOK, DESKS, coverUrl, deskUrl, normalizeBook, type CoverId, type DeskId } from "./book";

const file = (p: string) => existsSync(new URL(`../../public${p}`, import.meta.url));

describe("다이어리 책", () => {
  it("책상과 표지 그림이 모두 있음", () => {
    for (const d of Object.keys(DESKS) as DeskId[]) expect([d, file(deskUrl(d))]).toEqual([d, true]);
    for (const c of Object.keys(COVERS) as CoverId[]) expect([c, file(coverUrl(c)), !!COVER_EDGE[c]]).toEqual([c, true, true]);
  });
  it("이상한 저장값은 기본으로", () => {
    expect(normalizeBook(null)).toEqual(DEFAULT_BOOK);
    expect(normalizeBook({ desk: "moon", cover: "black", bind: 3 })).toEqual({ ...DEFAULT_BOOK, cover: "black" });
  });
  it("소리 파일이 모두 있음", () => {
    for (const s of ["ding", "page1", "page2", "page3"]) expect(file(`/sounds/${s}.mp3`)).toBe(true);
  });
});
