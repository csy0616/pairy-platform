import { describe, expect, it } from "vitest";
import { BEAUTY_OFF, BEAUTY_PRESETS, isBeautyOff, sameBeauty } from "./beauty";
import { MAKEUP_OFF, MAKEUP_PRESETS } from "./makeup";

describe("보정과 메이크업", () => {
  it("색만 고른 상태는 꺼진 것으로 봄", () => {
    expect(isBeautyOff({ ...BEAUTY_OFF, tone: 2, tail: 1, iris: 1 })).toBe(true);
    expect(isBeautyOff({ ...BEAUTY_OFF, liner: 1 })).toBe(false);
  });
  it("메이크업 세트를 바꿔도 보정은 그대로", () => {
    const now = { ...BEAUTY_OFF, ...BEAUTY_PRESETS[1].value, ...MAKEUP_PRESETS[6].value };
    expect(sameBeauty(BEAUTY_PRESETS[1].value, now)).toBe(true);
    expect(sameBeauty(MAKEUP_PRESETS[6].value, now)).toBe(true);
    expect(sameBeauty(BEAUTY_PRESETS[1].value, { ...now, ...MAKEUP_OFF })).toBe(true);
  });
});
