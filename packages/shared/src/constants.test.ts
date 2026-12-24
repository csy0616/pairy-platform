import { describe, expect, it } from "vitest";
import { canRespond, canTransition, cardTier, countdownLeft, isAlertActive, minFamSize } from "./constants";

describe("낙상 알림 상태 전이", () => {
  it("카운트다운에서는 취소나 전송만 가능", () => {
    expect(canTransition("countdown", "cancelled")).toBe(true);
    expect(canTransition("countdown", "sent")).toBe(true);
    expect(canTransition("countdown", "resolved")).toBe(false);
  });

  it("전송된 알림은 종료만 가능하고, 끝난 알림은 바뀌지 않음", () => {
    expect(canTransition("sent", "resolved")).toBe(true);
    expect(canTransition("sent", "cancelled")).toBe(false);
    expect(canTransition("cancelled", "sent")).toBe(false);
    expect(canTransition("resolved", "sent")).toBe(false);
  });

  it("진행 중 여부", () => {
    expect(isAlertActive("countdown")).toBe(true);
    expect(isAlertActive("sent")).toBe(true);
    expect(isAlertActive("cancelled")).toBe(false);
    expect(isAlertActive("resolved")).toBe(false);
  });
});

describe("받는 사람 응답", () => {
  it("앞으로만 진행", () => {
    expect(canRespond("delivered", "seen")).toBe(true);
    expect(canRespond("seen", "on_the_way")).toBe(true);
    expect(canRespond("calling", "seen")).toBe(false);
  });
});

describe("countdownLeft", () => {
  const start = new Date("2026-12-21T00:00:00Z");
  it("남은 초를 올림으로 계산", () => {
    expect(countdownLeft(start, 10, new Date("2026-12-21T00:00:03.200Z"))).toBe(7);
  });
  it("시간이 지나면 0", () => {
    expect(countdownLeft(start.toISOString(), 10, new Date("2026-12-21T00:01:00Z"))).toBe(0);
  });
});

describe("그룹 인원", () => {
  it("지금 멤버 수보다 적게 줄일 수 없음", () => {
    expect(minFamSize(5)).toBe(5);
  });

  it("혼자 있는 그룹도 최소 2명, 최대 30명", () => {
    expect(minFamSize(1)).toBe(2);
    expect(minFamSize(99)).toBe(30);
  });
});

describe("포카 등급", () => {
  it("맞댄 횟수에 따라 오르고 다음 등급까지 남은 횟수를 알려 줌", () => {
    expect(cardTier(0)).toMatchObject({ id: "basic", left: 3 });
    expect(cardTier(3)).toMatchObject({ id: "jelly", left: 7 });
    expect(cardTier(29)).toMatchObject({ id: "holo", left: 1 });
    expect(cardTier(100)).toMatchObject({ id: "chrome", next: null, left: 0 });
  });
});
