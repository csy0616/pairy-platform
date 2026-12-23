import { describe, expect, it } from "vitest";
import { buildReceipt, doneRate } from "./receipt";

const data = { day: "2026-12-23", steps: 3000, goal: 5000, meets_today: 0, new_friends: 0, meet_total: 12, device_id: null };
const labels = (d = data) => buildReceipt(d).points.map((p) => p.label);

describe("오늘의 영수증", () => {
  it("맞대기와 새 친구는 있었던 날에만 나옴", () => {
    expect(labels()).toEqual(["걸음 포인트"]);
    expect(labels({ ...data, meets_today: 2, new_friends: 1 })).toEqual(["걸음 포인트", "친구 맞대기 보너스", "새 친구 보너스"]);
  });
  it("평소 영수증 번호에 맞댄 횟수가 안 들어감", () => expect(buildReceipt(data).receiptNo.split("-")).toHaveLength(2));
  it("목표 달성률은 평균", () => {
    expect(doneRate([])).toBeNull();
    expect(doneRate([{ name: "공부", percent: 80 }, { name: "독서", percent: 45 }])).toBe(63);
  });
  it("목표와 음악이 영수증에 들어감", () => {
    const r = buildReceipt(data, undefined, { goals: [{ name: "운동", percent: 100 }], song: " 첫눈 " });
    expect([r.done, r.song]).toEqual([100, "첫눈"]);
  });
});
