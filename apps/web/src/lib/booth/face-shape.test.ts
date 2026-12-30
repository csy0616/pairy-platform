import { describe, expect, it } from "vitest";
import type { Pt } from "./face-geo";
import { faceShape } from "./face-shape";

// 폭 200, 미간 (300,200) 에서 턱 끝 (300,360) 까지인 얼굴
const face = (): Pt[] => {
  const p: Pt[] = Array.from({ length: 478 }, () => ({ x: 300, y: 260 }));
  const at: [number, number][] = [[100, -0.2], [100, 0.1], [98, 0.3], [94, 0.45], [88, 0.6], [80, 0.7], [70, 0.78], [58, 0.86], [44, 0.92], [28, 0.97], [14, 0.99]];
  [[127, 234, 93, 132, 58, 172, 136, 150, 149, 176, 148], [356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377]].forEach((side, k) =>
    side.forEach((i, n) => (p[i] = { x: 300 + (k ? 1 : -1) * at[n][0], y: 200 + at[n][1] * 160 })),
  );
  p[168] = { x: 300, y: 200 };
  p[152] = { x: 300, y: 360 };
  return p;
};
const size = { width: 600, height: 700 };
const by = (s: Partial<{ slim: number; bone: number; small: number }>, q: Pt) => {
  const m = faceShape(face(), { slim: 0, bone: 0, small: 0, ...s }, size)!.move(q);
  return { x: m.x - q.x, y: m.y - q.y };
};
const p = face();

describe("얼굴 윤곽", () => {
  it("끄면 아무것도 안 함", () => expect(faceShape(face(), { slim: 0, bone: 0, small: 0 }, size)).toBeNull());
  it("갸름하게: 턱선은 안으로, 턱 끝 · 입은 거의 그대로", () => {
    expect(by({ slim: 5 }, p[397]).x).toBeLessThan(-6);
    expect(by({ slim: 5 }, p[172]).x).toBeGreaterThan(6); // 반대쪽도 안으로
    expect(Math.abs(by({ slim: 5 }, p[152]).y)).toBeLessThan(0.5); // 턱이 짧아지지 않음
    expect(Math.abs(by({ slim: 5 }, { x: 330, y: 305 }).x)).toBeLessThan(5);
    expect(Math.abs(by({ slim: 5 }, p[397]).x)).toBeLessThan(16); // 가장 세게 해도 얼굴 폭의 8% 안
  });
  it("광대 축소: 광대가 턱보다 많이 들어감", () => {
    expect(-by({ bone: 5 }, p[323]).x).toBeGreaterThan(-by({ bone: 5 }, p[397]).x);
  });
  it("얼굴 작게: 비율은 그대로 작아짐", () => {
    const [w, h] = [by({ small: 5 }, p[454]).x - by({ small: 5 }, p[234]).x, by({ small: 5 }, p[152]).y - by({ small: 5 }, p[168]).y];
    expect(w / 200).toBeCloseTo(h / 160, 1);
    expect(w).toBeLessThan(-12);
  });
  it("다 켜도 접히지 않음 (오른쪽 픽셀은 늘 더 오른쪽에서 가져옴)", () => {
    const { map } = faceShape(face(), { slim: 5, bone: 5, small: 5 }, size)!;
    for (let y = 20; y < 690; y += 15) for (let x = 5; x < 590; x += 4) expect(map(x + 4, y).x).toBeGreaterThan(map(x, y).x);
  });
});
