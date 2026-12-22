import { describe, expect, it } from "vitest";
import { binderPages, spreadOf } from "./binder";

const wide = (n: number) => n >= 100;
describe("바인더 포켓", () => {
  it("비어 있어도 두 면이 펼쳐짐", () => expect(binderPages<number>([], wide)).toHaveLength(2));
  it("가로 카드는 한 줄을 혼자 쓰고, 앞줄 빈칸은 비워 둠", () => {
    const [p] = binderPages([1, 100, 2, 3], wide);
    expect(p.map((r) => r.items)).toEqual([[1, null], [100], [2, 3]]);
  });
  it("한 장도 빠지지 않고 면 수는 짝수", () => {
    const all = Array.from({ length: 31 }, (_, i) => (i % 5 === 0 ? 100 + i : i));
    const pages = binderPages(all, wide);
    expect(pages.length % 2).toBe(0);
    expect(pages.flat().flatMap((r) => r.items).filter((x) => x !== null)).toEqual(all);
    expect(spreadOf(pages, (x) => x === all[0])).toBe(0);
    expect(spreadOf(pages, (x) => x === all[30])).toBe(pages.length / 2 - 1);
  });
});
