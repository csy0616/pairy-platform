import { expect, it } from "vitest";
import { walk } from "./trail";

it("뒤로 가면 빼고 앞으로 가면 쌓음", () => {
  let l = walk([], "/home", false);
  l = walk(l, "/booth", false);
  l = walk(l, "/home", false); // 탭으로 다시 홈
  expect(l).toEqual(["/home", "/booth", "/home"]);
  expect(walk(l, "/booth", true)).toEqual(["/home", "/booth"]);
  expect(walk(["/photos"], "/home", true)).toEqual(["/home"]);
  expect(walk(["/home"], "/home", false)).toEqual(["/home"]);
});
