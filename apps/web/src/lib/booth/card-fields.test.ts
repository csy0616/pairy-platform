import { describe, expect, it } from "vitest";
import { FIELD_MAPS, cleanField, layoutFields, type FieldMap } from "./card-fields";

const measure = (t: string) => Array.from(t).length * 0.9; // 글자 하나 = 0.9em
const at = (map: FieldMap, fields: Parameters<typeof layoutFields>[1]) => Object.fromEntries(layoutFields(map, fields, measure).map((t) => [t.key, t]));

describe("학생증 글자 칸", () => {
  it("짧으면 인쇄된 글씨 크기 그대로, 이름표 옆에서 시작", () => {
    const { name } = at(FIELD_MAPS.schoolKr, { name: "하온" });
    expect(name.px).toBe(40);
    expect(name.x).toBe(FIELD_MAPS.schoolKr.slots.name!.x1);
  });
  it("길면 칸 안에 들어올 때까지 줄임", () => {
    for (const map of Object.values(FIELD_MAPS) as FieldMap[]) {
      const { name } = at(map, { name: "가".repeat(20) });
      expect(name.px).toBeLessThan(map.px);
      expect(name.x + measure(name.text) * name.px).toBeLessThanOrEqual(map.slots.name!.x2 + 0.01);
    }
  });
  it("학년 · 반 숫자는 뒤 글자 바로 앞에 붙음", () => {
    const { grade } = at(FIELD_MAPS.schoolKr, { grade: "3" });
    expect(grade.x + measure("3") * grade.px).toBeCloseTo(779);
  });
  it("생년월일 세 칸은 글자 크기가 같음", () => {
    const { year, month, day } = at(FIELD_MAPS.schoolKr, { year: "2009", month: "3", day: "14" });
    expect(new Set([year.px, month.px, day.px]).size).toBe(1);
  });
  it("날짜 칸이 한 줄인 카드는 이어서 쓰고, 빈칸은 건너뜀", () => {
    expect(at(FIELD_MAPS.ribbon, { month: "03", day: "14" }).date.text).toBe("03 . 14");
    expect(layoutFields(FIELD_MAPS.ribbon, { name: " " }, measure)).toEqual([]);
  });
  it("카드에 없는 칸은 그리지 않음", () => {
    expect(layoutFields(FIELD_MAPS.pearl, { no: "1", grade: "3" }, measure)).toEqual([]);
  });
  it("숫자 칸 다듬기", () => {
    expect(cleanField("year", "20a099")).toBe("2009");
    expect(cleanField("month", "13")).toBe("1");
    expect(cleanField("day", "31")).toBe("31");
  });
});
