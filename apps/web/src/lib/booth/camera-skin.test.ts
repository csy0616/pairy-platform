import { expect, it } from "vitest";
import { THEME_IDS } from "@/lib/theme";
import { CAMERA_SKINS, themeSkin } from "./camera-skin";

it("테마마다 맞는 카메라", () => {
  expect(THEME_IDS.map((t) => themeSkin(t, false))).toEqual(["cubic", "cubic", "cubicaqua", "cubic", "white"]);
  expect(themeSkin("mono", true)).toBe("black");
  for (const t of THEME_IDS) expect(CAMERA_SKINS).toHaveProperty(themeSkin(t, false));
});
