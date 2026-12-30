import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, isDark, isNight, normalizePrefs } from "./theme";

describe("테마 설정", () => {
  it("저녁 7시부터 아침 7시 전까지가 밤", () => {
    expect([18, 19, 23, 0, 6, 7].map(isNight)).toEqual([false, true, true, true, true, false]);
  });

  it("다크 모드는 모노 테마에서 밤에만", () => {
    expect(isDark({ theme: "mono", nightDark: true }, 22)).toBe(true);
    expect(isDark({ theme: "mono", nightDark: true }, 12)).toBe(false);
    expect(isDark({ theme: "mono", nightDark: false }, 22)).toBe(false);
    expect(isDark({ theme: "clean", nightDark: true }, 22)).toBe(false);
  });

  it("저장된 값이 깨져 있으면 기본값으로", () => {
    expect(normalizePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(normalizePrefs({ theme: "없는테마", bg: 3, nightDark: "yes" })).toEqual(DEFAULT_PREFS);
    expect(normalizePrefs({ theme: "gyaru", bg: "ribbon" })).toMatchObject({ theme: "gyaru", bg: "ribbon" });
  });
});
