import { describe, expect, it } from "vitest";
import { withForehead, type Pt } from "./face-geo";

// 200x300: hair 줄 위는 머리카락, 아래는 피부
const photo = (hair: number) => {
  const data = new Uint8ClampedArray(200 * 300 * 4);
  for (let y = 0; y < 300; y++) for (let x = 0; x < 200; x++) data.set(y < hair ? [48, 34, 30, 255] : [226, 184, 164, 255], (y * 200 + x) * 4);
  return { width: 200, height: 300, data } as unknown as ImageData;
};
const points = () => {
  const p: Pt[] = Array.from({ length: 478 }, () => ({ x: 100, y: 180 }));
  for (const [i, x, y] of [[234, 40, 180], [454, 160, 180], [152, 100, 270], [151, 100, 115], [10, 100, 100], [109, 88, 101], [338, 112, 101], [67, 76, 104], [297, 124, 104]]) p[i] = { x, y };
  return p;
};

describe("이마 찾기", () => {
  it("넓은 이마는 머리카락이 시작되는 곳까지 올라감", () => {
    const top = withForehead(photo(72), points())[10].y;
    expect(top).toBeGreaterThan(68);
    expect(top).toBeLessThan(84);
  });
  it("앞머리가 덮고 있으면 그대로", () => {
    expect(withForehead(photo(100), points())[10].y).toBeGreaterThan(96);
  });
});
