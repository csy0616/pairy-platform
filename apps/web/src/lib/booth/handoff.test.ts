import { expect, it } from "vitest";
import { giveShot, leaveForShot, shotFor, takeShot } from "./handoff";

const photo = {} as HTMLCanvasElement;

it("만들던 카드와 찍은 사진을 한 번만 돌려줌", () => {
  leaveForShot("id-card", { name: "하온" });
  expect(giveShot("id-card", photo)).toBe(true);
  expect(takeShot("pocha")).toBeNull();
  expect(takeShot("id-card")).toEqual({ state: { name: "하온" }, shot: photo });
  expect(takeShot("id-card")).toBeNull();
});
it("카메라 화면을 새로고침했으면 사진만 넘김", () => {
  expect(giveShot("pocha", photo)).toBe(false);
  expect(takeShot("pocha")).toEqual({ state: null, shot: photo });
});
it("모르는 곳은 무시", () => {
  expect(shotFor("home")).toBeNull();
  expect(shotFor("id-card")).toBe("id-card");
});
