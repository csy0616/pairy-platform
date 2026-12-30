import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { MEMOS, MEMO_TRAY, checkRows, dayNotes, memoLabel, playRows, readDay, readMonth, readMemo, shopRows, toggleRow } from "./memo";

it("고르는 화면에 모든 종류가 한 번씩 있고, 글꼴 파일이 있음", () => {
  expect(MEMO_TRAY.flatMap((g) => g.ids).sort()).toEqual(Object.keys(MEMOS).sort());
  for (const f of ["pinyon-script", "special-elite", "monsieur-la-doulaise"]) expect(existsSync(new URL(`../../public/fonts/${f}.woff2`, import.meta.url))).toBe(true);
});
it("영수증은 줄 끝 숫자를 값으로 읽고 더함", () => {
  expect(shopRows("떡볶이 4,500\n행복\n 버블티 L 5000원 ")).toEqual({
    rows: [{ name: "떡볶이", price: 4500 }, { name: "행복", price: null }, { name: "버블티 L", price: 5000 }],
    total: 9500,
  });
});
it("없어진 모양이나 색도 열림", () => {
  expect(readMemo({ style: "gone", tint: "gold", text: " " })).toEqual({ style: "spring", tint: "pink", title: "", text: " " });
  expect(memoLabel(readMemo({ style: "vellum", text: " " }))).toBe("겹친 종이");
});
it("달력은 제목에서 달을, 날짜로 시작하는 줄에서 표시할 날을 읽음", () => {
  expect(readMonth("2027.2")).toEqual({ y: 2027, mo: 2 });
  expect(readMonth("2026년 12월")).toEqual({ y: 2026, mo: 12 });
  expect(readMonth("2027.13")).toEqual({ y: 2027, mo: 1 });
  expect(dayNotes("14 지우 생일\n25일 크리스마스\n그냥 글\n3\n40 없음")).toEqual([{ day: 14, note: "지우 생일" }, { day: 25, note: "크리스마스" }, { day: 3, note: "" }]);
});
it("Today list 는 줄을 눌러 체크를 켜고 끔", () => {
  const on = toggleRow("걷기\n\n일기 쓰기", 1);
  expect(on).toBe("걷기\n✓ 일기 쓰기");
  expect(checkRows(on)).toEqual([{ done: false, text: "걷기" }, { done: true, text: "일기 쓰기" }]);
  expect(toggleRow(on, 1)).toBe("걷기\n일기 쓰기");
  expect(memoLabel(readMemo({ style: "order", text: on }))).toBe('Today list "걷기\n일기 쓰기"');
});
it("달력 한 칸과 플리 영수증 읽기", () => {
  expect(readDay("2027.2.14")).toEqual({ y: 2027, mo: 2, day: 14 });
  expect(readDay("12.31")).toEqual({ y: 2026, mo: 12, day: 31 });
  expect(readDay("2.30")).toEqual({ y: 2026, mo: 12, day: 25 });
  expect(playRows("첫눈 - 페어리 3:13\n그냥 노래")).toEqual([{ name: "첫눈 - 페어리", sec: 193 }, { name: "그냥 노래", sec: null }]);
});
