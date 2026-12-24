import { describe, expect, it } from "vitest";
import { MAX_YAW, nudge, rest, step, wingSpread } from "./keyring-motion";

const run = (s = rest(), sec = 1, from = 0, hold: Parameters<typeof step>[3] = null) => {
  for (let i = 0; i < sec * 60; i++) step(s, from + i / 60, 1 / 60, hold);
  return s;
};

describe("키링 흔들림", () => {
  it("건드리면 크게 흔들리다가 다시 잔잔해진다", () => {
    const s = rest();
    nudge(s, 1);
    let top = 0;
    for (let i = 0; i < 60; i++) {
      step(s, i / 60, 1 / 60, null);
      top = Math.max(top, Math.abs(s.roll));
    }
    expect(top).toBeGreaterThan(0.1);
    run(s, 12, 1);
    expect(Math.abs(s.roll)).toBeLessThan(0.08);
  });
  it("아무리 세게 돌려도 뽑아 둔 각도를 넘지 않는다", () => {
    const s = rest();
    for (let i = 0; i < 600; i++) {
      if (i % 20 === 0) nudge(s, 1, 6);
      step(s, i / 60, 1 / 60, null);
      expect(Math.abs(s.yaw)).toBeLessThanOrEqual(MAX_YAW);
      expect(Math.abs(s.roll)).toBeLessThanOrEqual(0.5);
    }
  });
  it("손가락으로 잡으면 그 자리로 온다", () => {
    const s = run(rest(), 1.5, 0, { roll: 0.2, yaw: -20 });
    expect(s.yaw).toBeCloseTo(-20, 0);
    expect(s.roll).toBeCloseTo(0.2, 1);
  });
  it("화면을 오래 떠났다 와도 튀지 않는다", () => {
    const s = rest();
    step(s, 0, 3600, null);
    expect(Number.isFinite(s.roll) && Math.abs(s.roll) < 0.1).toBe(true);
  });
  it("날개는 뒤집히지 않는다", () => {
    for (let t = 0; t < 10; t += 0.01) expect(wingSpread(t, 1)).toBeGreaterThan(0.6);
  });
});
