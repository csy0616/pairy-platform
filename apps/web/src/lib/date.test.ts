import { describe, expect, it } from "vitest";
import { dayLabel, shiftDay } from "./date";

describe("스티커북 날짜", () => {
  it("월 · 해가 바뀌어도 하루씩", () => {
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDay("2027-03-01", -1)).toBe("2027-02-28");
  });
  it("요일까지 표시", () => expect(dayLabel("2026-12-22")).toBe("12월 22일 화요일"));
});
