// 앱(apps/mobile)과 그 안에서 도는 웹(apps/web)이 주고받는 말. 바꾸면 양쪽을 같이 바꿔야 함
//   웹 -> 앱  window.ReactNativeWebView.postMessage(NativeRequest)
//   앱 -> 웹  window 의 "pairy-native" 이벤트 (NativeReply 또는 NativeEvent)

/** 요청 이름 -> [보내는 값, 돌려받는 값] */
export type NativeCalls = {
  "push.state": [null, { state: "on" | "off" | "denied" | "unsupported"; token: string | null }];
  "push.enable": [null, { state: "on" | "off" | "denied" | "unsupported"; token: string | null }];
  "push.settings": [null, null];
  "nfc.supported": [null, boolean];
  "nfc.read": [{ message: string }, { url: string | null }];
  "nfc.write": [{ url: string; message: string }, null];
  "nfc.cancel": [null, null];
  "ble.connect": [{ service: string; notify: string; namePrefixes: string[] }, { name: string }];
  "ble.disconnect": [null, null];
  "file.share": [{ name: string; mime: string; base64: string }, null];
  "link.share": [{ title: string; text: string; url: string }, null];
  /** 폰 맨 위 시계 · 배터리 글자색을 화면에 맞춤 */
  "status.dark": [{ dark: boolean }, null];
  haptic: [{ kind: "light" | "success" | "warning" }, null];
};
export type NativeCallName = keyof NativeCalls;
export type NativeRequest = { id: number; call: NativeCallName; payload: unknown };
export type NativeReply = { id: number; ok: true; value: unknown } | { id: number; ok: false; error: string };
export type NativeEvent =
  | { event: "ble.data"; base64: string }
  | { event: "ble.closed" };

/** 앱이 웹뷰 userAgent 뒤에 붙이는 표시 */
export const NATIVE_UA = "PairyApp";
