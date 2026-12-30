import { describe, expect, it } from "vitest";
import { cleanMask, fillBody, guidedFilter } from "./mask";

const W = 60;
const H = 80;
/** 동그란 머리 + 목 + 몸통 */
const person = () => {
  const p = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) if (Math.hypot(x - 30, y - 22) < 13 || (y >= 34 && Math.abs(x - 30) < 5) || (y >= 42 && Math.abs(x - 30) < 22)) p[y * W + x] = 1;
  return p;
};

describe("사람 마스크", () => {
  it("옷이 배경으로 잘못 보여도 몸이 사진 끝까지 이어짐", () => {
    const p = person();
    for (let y = 55; y < H; y++) for (let x = 0; x < W; x++) if (x < 25) p[y * W + x] = 0.1; // 왼쪽 몸이 잘려 나감
    fillBody(p, W, H);
    expect(p[(H - 1) * W + 12]).toBeGreaterThan(0.9);
    expect(p[(H - 1) * W + 3]).toBeLessThan(0.2); // 몸 바깥은 그대로 배경
    expect(p[5 * W + 5]).toBe(0);
    expect(p[37 * W + 18]).toBe(0); // 목 옆은 배경
  });

  it("작은 구멍은 메우고 떨어진 잡티는 지움", () => {
    const p = person();
    p[60 * W + 30] = p[60 * W + 31] = 0;
    p[3 * W + 3] = 1;
    const { alpha, area } = cleanMask(p, p, W, H);
    expect(alpha[60 * W + 30]).toBe(1);
    expect(alpha[3 * W + 3]).toBe(0);
    expect(area).toBeGreaterThan(0.3);
  });

  it("흐릿한 경계를 사진의 윤곽선으로 당겨 줌", () => {
    const guide = Float32Array.from({ length: W * H }, (_, i) => (i % W < 30 ? 0.1 : 0.9));
    const blurry = Float32Array.from({ length: W * H }, (_, i) => Math.min(1, Math.max(0, ((i % W) - 20) / 20)));
    const out = guidedFilter(guide, blurry, W, H, 8, 0.0005);
    const jump = (a: Float32Array) => a[40 * W + 31] - a[40 * W + 28];
    expect(jump(out)).toBeGreaterThan(jump(blurry) * 2);
  });
});
