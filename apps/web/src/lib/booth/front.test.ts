import { describe, expect, it } from "vitest";
import { FRONT_GROUPS, FRONT_IDS } from "./front";

describe("사진 프레임", () => {
  it("모든 프레임이 묶음에 한 번씩만 들어 있음", () => {
    const all = FRONT_GROUPS.flatMap((g) => g.items);
    expect(all).toHaveLength(new Set(all).size);
    expect(new Set(all)).toEqual(new Set(FRONT_IDS));
  });
});
