"use client";

// Pairy 앱(apps/mobile) 안에서 열렸을 때만 쓰는 통로. 브라우저에서는 isNativeApp() 이 false

import type { NativeCallName, NativeCalls, NativeEvent, NativeReply } from "@pairy/shared";

type Host = { ReactNativeWebView?: { postMessage(s: string): void } };
const host = () => (typeof window === "undefined" ? undefined : (window as unknown as Host).ReactNativeWebView);
export const isNativeApp = () => !!host();

let seq = 0;
export function native<K extends NativeCallName>(call: K, payload: NativeCalls[K][0], timeoutMs = 90_000): Promise<NativeCalls[K][1]> {
  return new Promise((resolve, reject) => {
    const app = host();
    if (!app) return reject(new Error("NOT_IN_APP"));
    const id = ++seq;
    const done = () => {
      clearTimeout(timer);
      window.removeEventListener("pairy-native", on);
    };
    const on = (e: Event) => {
      const m = (e as CustomEvent<NativeReply | NativeEvent>).detail;
      if (!("id" in m) || m.id !== id) return;
      done();
      if (m.ok) resolve(m.value as NativeCalls[K][1]);
      else reject(new Error(m.error));
    };
    const timer = setTimeout(() => {
      done();
      reject(new Error("NATIVE_TIMEOUT"));
    }, timeoutMs);
    window.addEventListener("pairy-native", on);
    app.postMessage(JSON.stringify({ id, call, payload }));
  });
}

export function onNative(fn: (e: NativeEvent) => void) {
  const on = (e: Event) => {
    const m = (e as CustomEvent<NativeReply | NativeEvent>).detail;
    if ("event" in m) fn(m);
  };
  window.addEventListener("pairy-native", on);
  return () => window.removeEventListener("pairy-native", on);
}
