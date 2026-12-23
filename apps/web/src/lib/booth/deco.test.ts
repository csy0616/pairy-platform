import { describe, expect, it } from "vitest";
import { actOn } from "./deco";

const at = (id: string, x = 0.5) => ({ id, x, y: 0.5, size: 0.2, rotation: 0 });
describe("고른 것 다루기", () => {
  const list = [at("a"), at("b"), at("c")];
  const ids = (l: { id: string }[]) => l.map((i) => i.id).join("");
  it("지우고, 앞뒤로 보냄", () => {
    expect(ids(actOn(list, "b", "remove").items)).toBe("ac");
    expect(actOn(list, "b", "remove").selected).toBeNull();
    expect(ids(actOn(list, "a", "front").items)).toBe("bca");
    expect(ids(actOn(list, "c", "back").items)).toBe("cab");
  });
  it("복제는 살짝 옆에, 새 것을 고른 상태로", () => {
    const r = actOn([at("a", 0.99)], "a", "copy");
    expect(r.items).toHaveLength(2);
    expect(r.items[1].x).toBe(1);
    expect(r.selected).toBe(r.items[1].id);
    expect(r.selected).not.toBe("a");
  });
  it("크기는 정해진 범위 안에서", () => {
    expect(actOn([{ ...at("a"), size: 1.19 }], "a", "bigger").items[0].size).toBe(1.2);
    expect(actOn([{ ...at("a"), size: 0.05 }], "a", "smaller").items[0].size).toBe(0.05);
    expect(actOn(list, "없음", "remove").items).toBe(list);
  });
});
