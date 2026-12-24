import { describe, expect, it } from "vitest";
import { MIXES, MIX_MAX, colorsOf, isMix, letterColors, mix, padColor } from "./color";
import { TEXT_INK_IDS, INK_IDS, mixLayers, textInk } from "./ink";

describe("여러 색 잇기", () => {
  it("한 글자마다 다음 색. 띄어쓰기는 세지 않고 줄이 바뀌어도 이어짐", () => {
    const [a, b, c] = ["#FF0000", "#00FF00", "#0000FF"];
    const [one, two] = letterColors("가 나\n다라", mix([a, b, c]));
    expect([one[0], one[2]]).toEqual([a, b]);
    expect(two).toEqual([c, a]);
  });
  it("잘못된 값은 빼고, 하나도 없으면 검정", () => {
    expect(colorsOf("mix:#FF0000,url(x),#00FF00")).toEqual(["#FF0000", "#00FF00"]);
    expect(colorsOf("mix:")).toEqual(["#1F1A22"]);
    expect(colorsOf("red")).toEqual(["#1F1A22"]);
    expect(colorsOf(mix(Array(20).fill("#FF0000")))).toHaveLength(MIX_MAX);
  });
  it("준비된 색은 모두 두 색 이상", () => MIXES.forEach((m) => expect(isMix(m.color)).toBe(true)));
  it("잉크마다 색이 달라도 겹의 수와 굵기는 같음", () => {
    const c = MIXES[0].color;
    for (const i of INK_IDS) expect(mixLayers(i, c).every((l) => l.colors.length === colorsOf(c).length)).toBe(true);
    for (const t of TEXT_INK_IDS) expect(new Set(colorsOf(c).map((x) => JSON.stringify(textInk(t).layers(x).map((l) => l.w)))).size).toBe(1);
  });
});
describe("팔레트", () => {
  it("위는 흰색, 가운데는 진한 색, 아래는 검정", () => {
    expect(padColor(0.3, 0)).toBe("#FFFFFF");
    expect(padColor(0, 0.5)).toBe("#FF0000");
    expect(padColor(1 / 3, 0.5)).toBe("#00FF00");
    expect(padColor(0.7, 1)).toBe("#000000");
  });
});
