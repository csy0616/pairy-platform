import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Fairy, Plan } from "@/lib/types";
import { KEYRING_IDS } from "./keyring-store";
import { ROOMS, dday, growth, opened, plansOn, sayOf, stageOf, streak, timeLabel } from "./fairy";

const plan = (v: Partial<Plan>): Plan => ({ id: "a", kind: "habit", title: "독서", days: [0, 1, 2, 3, 4, 5, 6], day: null, at: null, steps: [], since: "2026-12-01", until: null, ...v });
const T = "2026-12-24"; // 목요일
const noon = { hour: 12, minute: 0 };
const f: Fairy = { name: "페어리", fed: 5, candies: 0, room: "room", wear: "", born: T, fed_at: null };

describe("페어리", () => {
  it("별사탕 세 개로 피어나고 끝까지 자람", () => {
    expect([0, 2, 3, 13, 14, 36, 80, 500].map(stageOf)).toEqual([0, 0, 1, 1, 2, 3, 4, 4]);
    expect(growth(0)).toEqual({ left: 3, rate: 0, label: "아기 요정" });
    expect(growth(80)).toBeNull();
    expect(opened(4, 5)).toEqual(["리본"]);
    expect(opened(5, 6)).toEqual([]);
  });
  it("그날 할 일: 요일 · 날짜 · 끝난 것 · 시각 순서", () => {
    const list = [plan({ id: "a" }), plan({ id: "b", days: [1] }), plan({ id: "c", kind: "event", day: T, at: "15:00" }), plan({ id: "d", kind: "event", day: "2026-12-25" }), plan({ id: "e", until: "2026-12-20" }), plan({ id: "g", kind: "goal" })];
    expect(plansOn(list, [], T).map((p) => p.id)).toEqual(["c", "a"]);
    expect(plansOn(list, [{ plan_id: "b", day: T }], T).map((p) => p.id)).toEqual(["c", "a", "b"]);
    expect(plansOn(list, [], "2026-11-30")).toEqual([]);
  });
  it("이어서 해낸 날", () => {
    const p = [plan({ days: [2, 3, 4] })]; // 화 수 목
    const on = (d: string) => ({ plan_id: "a", day: d });
    expect(streak(p, [on("2026-12-23"), on("2026-12-22"), on("2026-12-17")], T)).toBe(3);
    expect(streak(p, [on(T), on("2026-12-22")], T)).toBe(1);
  });
  it("하는 말", () => {
    expect(sayOf({ ...f, fed: 0, candies: 3 }, [], [], T, noon)).toContain("피어날");
    expect(sayOf({ ...f, candies: 2 }, [], [], T, noon)).toContain("2개");
    expect(sayOf(f, [plan({ kind: "event", title: "치과", day: T, at: "15:30" })], [], T, noon)).toBe("오후 3시 30분에 치과!");
    expect(sayOf(f, [plan({})], [{ plan_id: "a", day: T }], T, noon)).toContain("다 했어요");
    expect(sayOf(f, [], [], T, { hour: 2, minute: 0 })).toBe("새근새근…");
    expect(timeLabel("00:05")).toBe("오전 12시 5분");
    expect([dday("2026-12-27", T), dday(T, T), dday("2026-12-22", T)]).toEqual(["D-3", "오늘까지", "2일 지남"]);
  });
  it("그림이 다 있음", () => {
    for (const n of [...KEYRING_IDS, ...Object.keys(ROOMS), "wear", "candy"]) expect(existsSync(new URL(`../../public/fairy/${n}.png`, import.meta.url)), n).toBe(true);
  });
});
