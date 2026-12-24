"use client";

// 지금 듣는 BGM. 화면을 옮겨도 이어지게 앱 전체에 하나만 두고, 플레이어(BgmDock)가 틂
//   다른 날의 다이어리를 펼쳐도 듣던 노래는 그대로. 그날의 BGM 을 눌러야 바뀜

import { useSyncExternalStore } from "react";
import { afterEnd, playable, shuffled, sourceOf, type Repeat, type Track } from "./bgm";

export type Playing = {
  /** 노래를 넣어 둔 날 */
  day: string;
  list: Track[];
  at: number;
  /** 플레이어 주소. 유튜브끼리 넘어갈 때는 같은 플레이어에 다음 영상만 불러서 at 만 바뀜 */
  src: string;
  /** 같은 주소를 다시 틀 때도 새로 열리게 */
  run: number;
  on: boolean;
};
export type Hit = "heart" | "next" | "list";

let now: Playing | null = null;
let hit: { key: Hit; n: number } = { key: "heart", n: 0 };
let frame: HTMLIFrameElement | null = null;
const watchers = new Set<() => void>();
const set = (v: Playing | null, key?: Hit) => {
  now = v;
  if (key) hit = { key, n: hit.n + 1 };
  watchers.forEach((f) => f());
};
const watch = (f: () => void) => {
  watchers.add(f);
  return () => void watchers.delete(f);
};
export const usePlaying = () => useSyncExternalStore(watch, () => now, () => null);
/** 방금 눌린 단추. 다른 데서 노래를 골라도 기계의 단추가 같이 눌림 */
export const useHit = () => useSyncExternalStore(watch, () => hit, () => hit);

const isTube = (v: Playing) => sourceOf(v.list[v.at]?.url ?? "")?.name.startsWith("유튜브") ?? false;
const TUBE = "https://www.youtube-nocookie.com";
/** 유튜브 플레이어에 말 걸기 */
const tell = (func: string, ...args: unknown[]) => frame?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), TUBE);
export const holdFrame = (el: HTMLIFrameElement | null) => {
  frame = el;
};
let ready = false; // 플레이어가 대답을 시작했는지
/** 소식을 보내 달라고 함. 대답할 때까지 되풀이해야 해서, 됐으면 true */
export const listen = () => {
  if (!ready) frame?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: "pairy" }), TUBE);
  return ready;
};

// ---------- 어디까지 들었는지. 자주 바뀌어서 따로 알림 ----------
/** loop = 되풀이할 구간. 끝을 아직 안 정했으면 to 가 null */
export type Pos = { t: number; d: number; loop: { from: number; to: number | null } | null };
const ZERO: Pos = { t: 0, d: 0, loop: null };
let pos = ZERO;
let deaf = 0; // 옮긴 직후에 늦게 온 시각은 흘려들음
let fresh = 0; // 새로 튼 직후에 늦게 온 '끝'도 흘려들음
const clocks = new Set<() => void>();
const setPos = (v: Partial<Pos>) => {
  pos = { ...pos, ...v };
  clocks.forEach((f) => f());
};
const watchPos = (f: () => void) => {
  clocks.add(f);
  return () => void clocks.delete(f);
};
export const usePos = () => useSyncExternalStore(watchPos, () => pos, () => ZERO);
export function seekBgm(sec: number) {
  if (!now || !isTube(now) || !pos.d) return;
  const t = Math.max(0, Math.min(pos.d - 0.5, sec));
  deaf = Date.now() + 900;
  tell("seekTo", t, true);
  // 구간 밖으로 옮기면 구간 반복은 풀림
  const out = pos.loop?.to != null && (t < pos.loop.from - 0.5 || t > pos.loop.to);
  setPos({ t, ...(out && { loop: null }) });
}
/** 한 번: 여기부터, 두 번: 여기까지, 세 번: 풀기 */
export function loopBgm() {
  const l = pos.loop;
  if (!l) return setPos({ loop: { from: pos.t, to: null } });
  if (l.to !== null) return setPos({ loop: null });
  const [from, to] = [Math.min(l.from, pos.t), Math.max(l.from, pos.t)];
  if (to - from < 2) return; // 너무 짧음
  setPos({ loop: { from, to } });
  seekBgm(from);
}

/** at 번째부터 틀기. 틀 수 있는 노래가 없으면 false */
export function playBgm(day: string, list: Track[], at = 0, step = 1, key: Hit = "heart"): boolean {
  const i = playable(list, at, step);
  if (i < 0) return false;
  const s = sourceOf(list[i].url)!;
  setPos(ZERO);
  if (ready && now && isTube(now) && s.video) {
    // 새로 열지 않고 영상만 바꿈: 폰에서도 저절로 이어짐
    deaf = fresh = Date.now() + 1200;
    tell("loadVideoById", s.video);
    set({ ...now, day, list, at: i, on: true }, key);
    return true;
  }
  ready = false;
  const src = s.embed!.startsWith(TUBE) ? `${s.embed}&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}` : s.embed!;
  set({ day, list, at: i, src, run: (now?.run ?? 0) + 1, on: true }, key);
  return true;
}
export function nextBgm(step = 1) {
  if (!now) return;
  if (step < 0 && pos.t > 3) return seekBgm(0); // 듣던 중이면 처음으로
  if (step > 0 && bgmLook().shuffle) return void playBgm(now.day, now.list, shuffled(now.list, now.at, Math.random()), 1, "next");
  playBgm(now.day, now.list, now.at + step, step, "next");
}
/** 멈췄다 다시. 유튜브가 아닌 곳은 멈추라고 할 수 없어서 플레이어를 닫았다가 다시 엶 */
export function toggleBgm() {
  if (!now) return;
  if (isTube(now)) tell(now.on ? "pauseVideo" : "playVideo");
  else if (!now.on) return void playBgm(now.day, now.list, now.at);
  set({ ...now, on: !now.on }, "heart");
}
export const pauseBgm = () => now?.on && toggleBgm();
export const stopBgm = () => {
  ready = false;
  setPos(ZERO);
  set(null);
};
/** 듣는 중인 날의 노래 목록을 고쳤을 때. 듣던 노래가 빠지면 끔 */
export function relistBgm(day: string, list: Track[]) {
  if (now?.day !== day) return;
  const cur = now.list[now.at];
  const at = list.findIndex((t) => t.url === cur.url && t.title === cur.title);
  if (at < 0) stopBgm();
  else set({ ...now, list, at });
}
function ended() {
  if (!now) return;
  const { repeat, shuffle } = bgmLook();
  const i = afterEnd(now.list, now.at, repeat, shuffle, Math.random());
  if (i < 0) return set({ ...now, on: false });
  if (i !== now.at) return void playBgm(now.day, now.list, i, 1, "next");
  deaf = fresh = Date.now() + 900;
  tell("seekTo", 0, true);
  tell("playVideo");
  setPos({ t: 0 });
}
let over: ReturnType<typeof setTimeout> | undefined;
/** 유튜브 플레이어가 알려 준 것: 틀기 · 멈춤 · 끝 · 시각 */
export function hear(data: unknown) {
  if (!now || typeof data !== "string") return;
  try {
    const { event, info } = JSON.parse(data) as { event?: string; info?: { playerState?: number; currentTime?: number; duration?: number } };
    if (!info || (event !== "infoDelivery" && event !== "initialDelivery")) return;
    ready = true;
    const st = info.playerState;
    if (st !== undefined) clearTimeout(over);
    if (st === 0 && Date.now() > fresh) {
      // 유튜브 플리는 곡 사이에도 끝났다고 해서, 다음 곡으로 안 넘어갈 때만
      if (sourceOf(now.list[now.at].url)?.video) return ended();
      over = setTimeout(ended, 4000);
    }
    const on = st === 1 ? true : st === 2 ? false : now.on;
    if (on !== now.on) set({ ...now, on });
    if (Date.now() < deaf) return;
    const t = typeof info.currentTime === "number" ? info.currentTime : pos.t;
    const d = typeof info.duration === "number" && info.duration > 0 ? info.duration : pos.d;
    if (pos.loop?.to != null && t >= pos.loop.to) return seekBgm(pos.loop.from);
    if (t !== pos.t || d !== pos.d) setPos({ t, d });
  } catch {
    /* 우리에게 온 말이 아님 */
  }
}

// ---------- 플레이어 모양과 되풀이. 이 기기에만 저장 ----------
export const SKINS = { mp3: "MP3", lp: "LP", cd: "CD", tape: "카세트", hand: "손글씨", pill: "알약" } as const;
export type SkinId = keyof typeof SKINS;
export const SHELLS = { lilac: ["라일락", "none", "#cfc2ee"], pink: ["핑크", "hue-rotate(68deg) saturate(1.5) brightness(1.05)", "#f6bdd6"], mint: ["민트", "hue-rotate(-92deg) saturate(1.1) brightness(1.05)", "#b9e8dc"], silver: ["실버", "saturate(0.08) brightness(1.08)", "#d9d8dc"], black: ["블랙", "saturate(0.1) brightness(0.36) contrast(1.25)", "#34323a"] } as const;
export type ShellId = keyof typeof SHELLS;
type Look = { skin: SkinId; shell: ShellId; repeat: Repeat; shuffle: boolean };
const KEY = "pairy-bgm-look";
const FIRST: Look = { skin: "mp3", shell: "lilac", repeat: "all", shuffle: false };
let look: Look | null = null;
export function bgmLook(): Look {
  if (look) return look;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    look = { skin: v?.skin in SKINS ? v.skin : FIRST.skin, shell: v?.shell in SHELLS ? v.shell : FIRST.shell, repeat: ["all", "one", "off"].includes(v?.repeat) ? v.repeat : FIRST.repeat, shuffle: v?.shuffle === true };
  } catch {
    look = FIRST;
  }
  return look;
}
export function setBgmLook(v: Partial<Look>) {
  look = { ...bgmLook(), ...v };
  try {
    localStorage.setItem(KEY, JSON.stringify(look));
  } catch {
    /* 이번만 */
  }
  watchers.forEach((f) => f());
}
export const useBgmLook = () => useSyncExternalStore(watch, bgmLook, () => FIRST);
