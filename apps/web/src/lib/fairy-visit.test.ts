import { describe, expect, it } from "vitest";
import { occasionLines } from "./occasions";
import { A_DAY, REST, linesFor, mayVisit, pickLine, willVisit, type Mood } from "./fairy-visit";

const m: Mood = { path: "/fam", hour: 9, day: "2027-03-02", bud: false, candies: 0, left: [], hello: false };
describe("페어리 깜짝 방문", () => {
  it("급하거나 만드는 중인 화면에는 안 옴", () => {
    for (const p of ["/", "/fall", "/fall/1/sent", "/alerts/3", "/booth", "/booth/id", "/booth/1/edit", "/receipt/deco", "/login", "/fairy", "/card/123456", "/fam/1/book/2027-01-01"]) expect(mayVisit(p), p).toBe(false);
    for (const p of ["/home", "/fam", "/fam/1", "/binder/diary", "/binder", "/photos", "/card", "/my"]) expect(mayVisit(p), p).toBe(true);
  });
  it("하루 첫 만남은 꼭, 그다음은 푹 쉬었다가 가끔", () => {
    const [d, log] = ["2027-03-02", { day: "2027-03-02", count: 1, sent: 0, at: 0 }];
    expect([willVisit(null, d, 0, 0.99), willVisit(log, "2027-03-03", 1, 0.99)]).toEqual([true, true]);
    expect([willVisit(log, d, REST - 1, 0), willVisit(log, d, REST, 0.1), willVisit(log, d, REST, 0.9)]).toEqual([false, true, false]);
    expect(willVisit({ ...log, count: A_DAY }, d, REST * 9, 0)).toBe(false);
  });
  it("돌려보낸 날, 하루 한 번, 안 오기", () => {
    const [d, log] = ["2027-03-02", { day: "2027-03-02", count: 1, sent: 1, at: 0 }];
    expect(willVisit(log, d, REST * 9, 0)).toBe(false);
    expect([willVisit({ ...log, sent: 0 }, d, REST * 9, 0, "once"), willVisit(null, d, 0, 0, "once"), willVisit(null, d, 0, 0, "off")]).toEqual([false, true, false]);
  });
  it("때와 화면에 맞는 말", () => {
    expect(linesFor({ ...m, hello: true })).toContain("좋은 아침! 오늘도 파이팅!");
    expect(linesFor({ ...m, hello: true, party: occasionLines({ id: "xmas", left: 1 }) })).toContain("메리 크리스마스 이브!");
    expect(linesFor({ ...m, left: [{ title: "치과", at: "15:00" }] })).toContain("오후 3시, 치과 잊지 마요!");
    expect(linesFor({ ...m, bud: true })).toHaveLength(1);
    for (let hour = 0; hour < 24; hour++) for (const l of linesFor({ ...m, hour })) expect(l).not.toMatch(/팸|크루|갓생/);
  });
  it("방금 한 말은 안 함", () => expect(pickLine(["가", "나"], ["가"], 0)).toBe("나"));
});
