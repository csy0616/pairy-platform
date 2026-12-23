import { describe, expect, it } from "vitest";
import { PATTERN_GROUPS, PATTERN_IDS } from "./patterns";

describe("프레임 무늬", () => {
  it("모든 무늬가 묶음에 한 번씩만 들어 있음", () => {
    const all = PATTERN_GROUPS.flatMap((g) => g.items);
    expect(all).toHaveLength(new Set(all).size);
    expect(new Set(all)).toEqual(new Set(PATTERN_IDS));
  });
});
