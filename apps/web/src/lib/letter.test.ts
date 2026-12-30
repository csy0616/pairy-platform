import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LETTER_DEFAULT, SEALS, normalizeLetter, sealOf, shouldOpen } from "./letter";
import { THEME_IDS } from "./theme";

const base = { prefs: LETTER_DEFAULT, mine: "friends", from: "friends", seen: false } as const;
const file = (p: string) => existsSync(new URL(`../../public/letter/${p}`, import.meta.url));

describe("편지로 받기", () => {
  it("친구끼리는 처음 한 번만 열림", () => {
    expect(shouldOpen(base)).toBe(true);
    expect(shouldOpen({ ...base, seen: true })).toBe(false);
  });
  it("업무용으로 쓰는 사람에게는 고르기 전까지 안 나옴", () => {
    expect(shouldOpen({ ...base, mine: "portfolio" })).toBe(false);
    expect(shouldOpen({ ...base, mine: "portfolio", prefs: { on: true, seal: "theme" } })).toBe(true);
  });
  it("업무용 명함은 받는 사람이 켜 두었어도 바로 열림", () => expect(shouldOpen({ ...base, from: "portfolio", prefs: { on: true, seal: "red" } })).toBe(false));
  it("끄면 안 나옴", () => expect(shouldOpen({ ...base, prefs: { on: false, seal: "theme" } })).toBe(false));
  it("이상한 저장값은 기본으로", () => expect(normalizeLetter({ on: "yes", seal: "gold" })).toEqual(LETTER_DEFAULT));
  it("테마마다 봉투와 실링 그림이 있음", () => {
    for (const t of [...THEME_IDS, "dark"] as const) {
      for (const p of ["front", "inside", "pocket", "flap", "flapin"]) expect(file(`${t}/${p}.webp`)).toBe(true);
      expect(file(`seal-${sealOf("theme", t)}.webp`)).toBe(true);
    }
    for (const s of Object.keys(SEALS)) if (s !== "theme") expect(file(`seal-${s}.webp`)).toBe(true);
  });
});
