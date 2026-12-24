import { describe, expect, it } from "vitest";
import { actOn, layText } from "./deco";

const at = (id: string, x = 0.5) => ({ id, x, y: 0.5, size: 0.2, rotation: 0 });
describe("고른 것 다루기", () => {
  const list = [at("a"), at("b"), at("c")];
  const ids = (l: { id: string }[]) => l.map((i) => i.id).join("");
  it("지우고, 앞뒤로 보냄", () => {
    expect(ids(actOn(list, "b", "remove").items)).toBe("ac");
    expect(actOn(list, "b", "remove").selected).toBeNull();
    expect(ids(actOn(list, "a", "up").items)).toBe("bac");
    expect(ids(actOn(list, "c", "down").items)).toBe("acb");
    expect(ids(actOn(list, "c", "up").items)).toBe("abc");
  });
  it("순서는 겹친 것만 넘어감. 떨어져 있는 것은 건너뜀", () => {
    const far = [at("a", 0.2), at("b", 0.9), at("c", 0.25)];
    expect(ids(actOn(far, "a", "up").items)).toBe("bca");
    expect(actOn(far, "b", "up").items).toBe(far);
  });
  it("반전은 누를 때마다 뒤집히고 순서는 그대로", () => {
    const r = actOn(list, "a", "flip").items;
    expect(ids(r)).toBe("abc");
    expect(r[0]).toMatchObject({ flip: true });
    expect(actOn(r, "a", "flip").items[0]).toMatchObject({ flip: false });
  });
  it("복제는 살짝 옆에, 새 것을 고른 상태로", () => {
    const r = actOn([at("a", 0.99)], "a", "copy");
    expect(r.items).toHaveLength(2);
    expect(r.items[1].x).toBe(1);
    expect(r.selected).toBe(r.items[1].id);
    expect(r.selected).not.toBe("a");
  });
  it("글자는 그림보다 작게 줄일 수 있고, 이미 작은 것이 갑자기 커지지 않음", () => {
    const t = (size: number) => [{ ...at("a"), kind: "text", size }];
    expect(actOn(t(0.04), "a", "smaller").items[0].size).toBeLessThan(0.04);
    expect(actOn(t(0.008), "a", "smaller").items[0].size).toBe(0.008);
  });
  it("크기는 정해진 범위 안에서", () => {
    expect(actOn([{ ...at("a"), size: 1.19 }], "a", "bigger").items[0].size).toBe(1.2);
    expect(actOn([{ ...at("a"), size: 0.05 }], "a", "smaller").items[0].size).toBe(0.05);
    expect(actOn(list, "없음", "remove").items).toBe(list);
  });
});

describe("긴 글 놓기", () => {
  const long = "오늘은 지우랑 서연이랑 같이 네컷도 찍고 붕어빵도 먹고 눈사람도 만들었는데 손이 너무 시려웠다";
  it("읽을 수 있는 크기로 줄을 나누고 글자는 하나도 잃지 않음", () => {
    const r = layText(long, "bold");
    expect(r.text.split("\n").length).toBeGreaterThan(1);
    expect(r.size).toBeGreaterThan(0.045);
    expect(r.text.replaceAll("\n", " ")).toBe(long);
  });
  it("띄어쓰기가 없어도 나눔. 짧은 글은 그대로", () => {
    expect(layText("가".repeat(60), "bold").text.replaceAll("\n", "")).toBe("가".repeat(60));
    expect(layText("좋은 하루", "bold")).toEqual({ text: "좋은 하루", size: 0.1 });
  });
});
