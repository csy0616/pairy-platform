import { afterEach, expect, test, vi } from "vitest";
import { lineReader } from "./serial";
import { native } from "./native";

afterEach(() => vi.unstubAllGlobals());

/** 앱 흉내: 받은 요청에 reply 로 답함 */
function fakeApp(reply: (r: { id: number; call: string; payload: unknown }) => unknown) {
  const w = new EventTarget() as EventTarget & Record<string, unknown>;
  w.ReactNativeWebView = {
    postMessage: (s: string) => queueMicrotask(() => w.dispatchEvent(new CustomEvent("pairy-native", { detail: reply(JSON.parse(s)) }))),
  };
  vi.stubGlobal("window", w);
}

test("앱의 답을 요청 번호로 짝지어 돌려줌", async () => {
  fakeApp((r) => ({ id: r.id, ok: true, value: r.call === "nfc.read" ? { url: "u" } : true }));
  const [a, b] = await Promise.all([native("nfc.read", { message: "" }), native("nfc.supported", null)]);
  expect(a).toEqual({ url: "u" });
  expect(b).toBe(true);
});

test("앱의 오류는 예외로", async () => {
  fakeApp((r) => ({ id: r.id, ok: false, error: "NFC_OFF" }));
  await expect(native("nfc.supported", null)).rejects.toThrow("NFC_OFF");
});

test("브라우저에서는 바로 실패", async () => {
  vi.stubGlobal("window", new EventTarget());
  await expect(native("nfc.supported", null)).rejects.toThrow("NOT_IN_APP");
});

test("한글이 중간에서 잘린 블루투스 조각도 이어 붙임", () => {
  const lines: string[] = [];
  const push = lineReader((l) => lines.push(l));
  const bytes = new TextEncoder().encode("상태=정상\n@{\"g\":1}\n끝나지 않은");
  for (let i = 0; i < bytes.length; i += 4) push(bytes.slice(i, i + 4));
  expect(lines).toEqual(["상태=정상", '@{"g":1}']);
});
