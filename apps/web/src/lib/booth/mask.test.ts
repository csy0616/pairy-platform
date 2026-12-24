import { describe, expect, it } from "vitest";
import { cleanEdge, cleanMask, fillBody, guidedFilter, lookBoxes, personBox } from "./mask";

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
    // 밝기는 비슷하고 색만 다른 경계
    const guide = Float32Array.from({ length: W * H * 3 }, (_, i) => (((i / 3) | 0) % W < 30 ? [0.8, 0.3, 0.3] : [0.3, 0.5, 0.75])[i % 3]);
    const blurry = Float32Array.from({ length: W * H }, (_, i) => Math.min(1, Math.max(0, ((i % W) - 20) / 20)));
    const out = guidedFilter(guide, blurry, W, H, 8, 0.0005);
    const jump = (a: Float32Array) => a[40 * W + 31] - a[40 * W + 28];
    expect(jump(out)).toBeGreaterThan(jump(blurry) * 2);
  });

  it("사람 둘레를 빠짐없이 겹쳐서 다시 봄", () => {
    const p = person();
    const b = personBox(p, W, H)!;
    const list = lookBoxes(b, W, H);
    expect(list.length).toBeGreaterThan(2);
    for (let y = b.y; y < b.y + b.h; y += 4)
      for (let x = b.x; x < b.x + b.w; x += 4) expect(list.slice(1).some((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h), `${x},${y}`).toBe(true);
    for (const t of list) expect(t.x >= 0 && t.y >= 0 && t.x + t.w <= W + 0.01 && t.y + t.h <= H + 0.01).toBe(true);
    expect(personBox(new Float32Array(W * H), W, H)).toBeNull();
  });

  it("몸 옆에 떨어진 손은 남기고 멀리 있는 조각은 지움", () => {
    const p = person();
    const put = (cx: number, cy: number) => {
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) p[(cy + y) * W + cx + x] = 1;
    };
    put(56, 60); // 몸통 바로 옆
    put(4, 8);
    const { alpha } = cleanMask(p, p, W, H);
    expect(alpha[60 * W + 56]).toBeGreaterThan(0.9);
    expect(alpha[8 * W + 4]).toBe(0);
  });

  it("반투명한 가장자리의 배경색을 사람 색으로", () => {
    const alpha = Float32Array.from({ length: W * H }, (_, i) => (i % W < 30 ? 1 : i % W < 33 ? 0.4 : 0));
    const rgb = Float32Array.from({ length: W * H * 3 }, (_, i) => (((i / 3) | 0) % W < 30 ? [0.9, 0.6, 0.5] : [0, 1, 0])[i % 3]);
    cleanEdge(rgb, alpha, W, H, 5);
    expect(rgb[(40 * W + 31) * 3]).toBeGreaterThan(0.5);
  });
});
