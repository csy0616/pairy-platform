import { describe, expect, it } from "vitest";
import { keepList } from "./draft";

const done = (id: string) => ({ id, photoId: `p-${id}` });

describe("꾸미던 사진 남겨 두기", () => {
  it("새로 찍으면 완성하지 않은 것은 버리고 완성한 것은 남김", () => {
    const { keep, drop } = keepList([{ id: "b", photoId: null }, done("a")], "c");
    expect(keep.map((e) => e.id)).toEqual(["c", "a"]);
    expect(drop.map((e) => e.id)).toEqual(["b"]);
  });
  it("다섯 개까지만", () => {
    const { keep, drop } = keepList(["1", "2", "3", "4", "5"].map(done), "new");
    expect(keep.map((e) => e.id)).toEqual(["new", "1", "2", "3", "4"]);
    expect(drop.map((e) => e.id)).toEqual(["5"]);
  });
});
