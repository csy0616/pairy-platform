import { describe, expect, it } from "vitest";
import { DECO_FONTS, DIARY_FONT, FONT_CATALOG, FONT_STARTER } from "./booth/fonts";
import { FONT_DEFAULT, addFont, fontName, moveFont, normalizeFonts, pickable, removeFont, renameFont, toggleFav } from "./font-prefs";

describe("글씨체 목록", () => {
  it("모두 있는 글씨체이고 겹치지 않음. id 는 DB 칸(20자)에 들어감", () => {
    expect(new Set(FONT_CATALOG).size).toBe(FONT_CATALOG.length);
    expect(FONT_CATALOG).toHaveLength(31);
    expect(FONT_STARTER.every((f) => FONT_CATALOG.includes(f))).toBe(true);
    expect(FONT_STARTER).toContain(DIARY_FONT);
    expect(Object.keys(DECO_FONTS).every((f) => f.length <= 20)).toBe(true);
  });
});
describe("내 글씨체", () => {
  it("즐겨찾기가 먼저, 지운 글씨체라도 지금 쓰는 것은 보임", () => {
    const p = toggleFav(FONT_DEFAULT, "single");
    expect(pickable(p, "all")[0]).toBe("single");
    expect(pickable(p, "ja")).toEqual(["hachi"]);
    expect(pickable(removeFont(p, "brush"), "all", "brush")[0]).toBe("brush");
  });
  it("받기, 지우기, 순서. 지우면 즐겨찾기도 빠지고 마지막 하나는 남음", () => {
    expect(addFont(FONT_DEFAULT, "gugi").mine.at(-1)).toBe("gugi");
    expect(removeFont(toggleFav(FONT_DEFAULT, "neat"), "neat").fav).toEqual([]);
    expect(removeFont({ ...FONT_DEFAULT, mine: ["neat"] }, "neat").mine).toEqual(["neat"]);
    expect(moveFont(FONT_DEFAULT, "petal", -1).mine.slice(0, 2)).toEqual(["petal", "novel"]);
    expect(moveFont(FONT_DEFAULT, "novel", -1)).toBe(FONT_DEFAULT);
  });
  it("이름을 비우면 원래 이름", () => {
    const p = renameFont(FONT_DEFAULT, "brush", " 내 붓 ");
    expect(fontName(p, "brush")).toBe("내 붓");
    expect(fontName(renameFont(p, "brush", " "), "brush")).toBe("나눔붓");
  });
  it("저장된 값이 이상하면 고쳐서 읽음", () => {
    expect(normalizeFonts(null)).toBe(FONT_DEFAULT);
    expect(normalizeFonts({ mine: ["gugi", "gugi", "없는것"], fav: ["neat", "gugi"], names: { gugi: "간판", x: "?" } })).toEqual({ mine: ["gugi"], fav: ["gugi"], names: { gugi: "간판" } });
  });
});
