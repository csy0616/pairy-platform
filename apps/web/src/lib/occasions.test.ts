import { describe, expect, it } from "vitest";
import { OCCASIONS, isBirthday, isToday, nearOccasion, occasionLines, type OccId } from "./occasions";

describe("기념일", () => {
  it("가장 가까운 날", () => {
    expect(nearOccasion("2026-12-01", null)).toEqual({ id: "xmas", left: 24 });
    expect(nearOccasion("2026-12-24", null)).toEqual({ id: "xmas", left: 1 });
    expect(nearOccasion("2026-12-26", null)).toEqual({ id: "newyear", left: 6 });
    expect(nearOccasion("2027-02-07", null)).toEqual({ id: "seollal", left: 0 });
    expect(nearOccasion("2027-02-10", null)).toEqual({ id: "valentine", left: 4 });
    expect(nearOccasion("2027-06-10", null)).toBeNull();
  });
  it("생일: 같은 날이면 먼저, 2월 29일은 평년에 28일", () => {
    expect(nearOccasion("2026-12-25", "12-25")?.id).toBe("birthday");
    expect([nearOccasion("2027-02-28", "02-29"), nearOccasion("2028-02-29", "02-29")]).toEqual([{ id: "birthday", left: 0 }, { id: "birthday", left: 0 }]);
    expect(nearOccasion("2026-12-30", "01-02")).toEqual({ id: "newyear", left: 2 });
    expect(["02-29", "12-31", "02-30", "13-01", "1-1", null].map(isBirthday)).toEqual([true, true, false, false, false, false]);
  });
  it("당일 인사와 기다리는 말", () => {
    expect([isToday({ id: "xmas", left: 1 }), isToday({ id: "valentine", left: 1 }), isToday(null)]).toEqual([true, false, false]);
    expect(occasionLines({ id: "xmas", left: 5 })).toMatchObject({ hello: null, lines: expect.arrayContaining(["크리스마스까지 5일!"]) });
    for (const id of Object.keys(OCCASIONS) as OccId[]) for (const l of occasionLines({ id, left: 1 }).lines) expect(l).not.toMatch(/(스|데이|해)이에요/);
  });
});
