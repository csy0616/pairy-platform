"use client";

// 이 기기에서 알림 받기 (Web Push). iPhone 은 홈 화면에 추가한 뒤에만 됨

import { api } from "@/lib/api";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const OFF_KEY = "pairy-push-off"; // 사용자가 직접 끈 기기. 로그아웃 때문에 꺼진 것과 구분
export type PushState = "on" | "off" | "denied" | "unsupported" | "needs-install" | "not-configured";

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

function turnedOff(set?: boolean) {
  try {
    if (set === true) localStorage.setItem(OFF_KEY, "1");
    else if (set === false) localStorage.removeItem(OFF_KEY);
    return localStorage.getItem(OFF_KEY) === "1";
  } catch {
    return false;
  }
}

export async function pushState(): Promise<PushState> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return isIos() && !installed() ? "needs-install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (!VAPID) return "not-configured";
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ? "on" : "off";
}

function keyBytes(base64url: string) {
  const s = atob(base64url.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(base64url.length / 4) * 4, "="));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function register(): Promise<PushState> {
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID) });
  await api.savePushToken(JSON.stringify(sub), "web");
  return "on";
}

/** 꼭 버튼을 누른 순간에 부르기: 브라우저가 그때만 권한 창을 띄워 줌 */
export async function enablePush(): Promise<PushState> {
  turnedOff(false);
  return (await Notification.requestPermission()) === "granted" ? register() : pushState();
}

/** 로그인한 뒤: 이미 허락한 기기면 지금 계정으로 다시 등록 (로그아웃했다 돌아와도 SOS 를 놓치지 않게) */
export async function syncPush(): Promise<PushState> {
  const s = await pushState();
  return (s === "on" || s === "off") && !turnedOff() && Notification.permission === "granted" ? register() : s;
}

/** byUser = false 는 로그아웃할 때: 다음에 로그인하면 다시 켜짐 */
export async function disablePush(byUser = true): Promise<PushState> {
  if (byUser) turnedOff(true);
  const reg = await navigator.serviceWorker?.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await api.removePushToken(JSON.stringify(sub));
    await sub.unsubscribe();
  }
  return "off";
}
