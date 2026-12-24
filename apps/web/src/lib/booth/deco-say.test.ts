import { expect, it } from "vitest";
import { sayDeco } from "./deco-say";

const s = { id: "a", kind: "sticker", x: 0.5, y: 0.5, size: 0.2, rotation: 0 };
const t = { id: "b", kind: "text", text: "안녕", x: 0.5, y: 0.5, size: 0.2, rotation: 0 };
const none = { items: [], strokes: [] };

it("한 일을 이름으로", () => {
  const one = { items: [s], strokes: [] };
  expect(sayDeco(one, one)).toBeNull();
  expect(sayDeco(none, one)).toBe("스티커 붙이기");
  expect(sayDeco(one, { ...one, items: [s, t] })).toBe('글씨 "안녕" 붙이기');
  expect(sayDeco(one, none)).toBe("스티커 지우기");
  expect(sayDeco({ items: [s, t], strokes: [] }, none)).toBe("모두 지우기");
  expect(sayDeco(one, { items: [{ ...s, x: 0.7 }], strokes: [] })).toBe("스티커 옮기기");
  expect(sayDeco(one, { items: [{ ...s, x: 0.7, size: 0.3 }], strokes: [] })).toBe("스티커 크기 바꾸기");
  expect(sayDeco(one, { items: [{ ...s, flip: true }], strokes: [] })).toBe("스티커 뒤집기");
  expect(sayDeco({ items: [s, t], strokes: [] }, { items: [t, s], strokes: [] })).toBe("앞뒤 순서 바꾸기");
  expect(sayDeco(none, { items: [], strokes: [{}] })).toBe("펜으로 그리기");
});
