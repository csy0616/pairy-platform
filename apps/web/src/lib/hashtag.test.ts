import { expect, it } from "vitest";
import { splitTags, tagsOf } from "./hashtag";

it("태그를 나누고, 다시 이으면 원래 글", () => {
  const t = "눈 온다 #겨울 #Winter, 끝!(#봄)";
  expect(tagsOf(t)).toEqual(["겨울", "winter", "봄"]);
  expect(splitTags(t).map((p) => p.text).join("")).toBe(t);
  expect(tagsOf("# 혼자 ##둘")).toEqual(["둘"]);
  expect(tagsOf(null)).toEqual([]);
});
