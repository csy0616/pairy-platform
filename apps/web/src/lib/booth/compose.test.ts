import { expect, it } from "vitest";
import { frontOf } from "./compose";

it("따로 고른 컷만 그 프레임, 나머지는 모두의 프레임", () => {
  const l = { front: "film", frontColor: "black", fronts: [null, { front: "cubic", frontColor: "pink" }] } as const;
  const look = { ...l, fronts: [...l.fronts] };
  expect(frontOf(look, 0)).toEqual({ front: "film", frontColor: "black" });
  expect(frontOf(look, 1)).toEqual({ front: "cubic", frontColor: "pink" });
  expect(frontOf(look, 3).front).toBe("film");
  expect(frontOf({ front: "none", frontColor: "white" }, 0).front).toBe("none");
});
