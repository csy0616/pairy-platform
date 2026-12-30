import { describe, expect, it } from "vitest";
import FRAMES from "./keyring-frames.json";
import { KEYRINGS, KEYRING_IDS, themeKeyring } from "./keyring-store";
import { THEME_IDS } from "./theme";

describe("키링 모양", () => {
  it("고를 수 있는 모양마다 각도별 자리가 다 있다", () => {
    for (const id of KEYRING_IDS) {
      const m = FRAMES[id];
      expect(m.f, id).toHaveLength(15);
      for (const f of m.f) expect([f.x.length, f.y.length, f.h.length]).toEqual([8, 8, 2]);
    }
  });
  it("어떤 테마든 어울리는 키링이 있다", () => {
    for (const t of THEME_IDS) expect(themeKeyring(t) in KEYRINGS).toBe(true);
  });
});
