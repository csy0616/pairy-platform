"use client";

// 화면에 내리는 눈 · 비, 기념일, 내 생일. 이 기기에만 저장 (생일은 월 · 일만, 서버로 보내지 않음)

import { useSyncExternalStore } from "react";
import { kstDate } from "./date";
import { isBirthday, nearOccasion, type Near } from "./occasions";

export type Season = { sky: boolean; party: boolean; birthday: string | null };
const KEY = "pairy-season";
const FIRST: Season = { sky: true, party: true, birthday: null };
let now: Season | null = null;
let near: { key: string; v: Near | null } | null = null;
const watchers = new Set<() => void>();

export function readSeason(): Season {
  if (now) return now;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    now = { sky: v?.sky !== false, party: v?.party !== false, birthday: isBirthday(v?.birthday) ? v.birthday : null };
  } catch {
    now = FIRST;
  }
  return now;
}
export function setSeason(patch: Partial<Season>) {
  now = { ...readSeason(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(now));
  } catch {
    /* 이번만 */
  }
  watchers.forEach((f) => f());
}
/** 지금 챙길 기념일. 꺼 뒀으면 null */
export function occasionNow(): Near | null {
  const s = readSeason();
  if (!s.party) return null;
  const key = `${kstDate()} ${s.birthday}`;
  if (near?.key !== key) near = { key, v: nearOccasion(kstDate(), s.birthday) };
  return near.v;
}
const watch = (f: () => void) => {
  watchers.add(f);
  document.addEventListener("visibilitychange", f); // 자정을 넘기고 돌아왔을 때
  return () => {
    watchers.delete(f);
    document.removeEventListener("visibilitychange", f);
  };
};
export const useSeason = () => useSyncExternalStore(watch, readSeason, () => FIRST);
export const useOccasion = () => useSyncExternalStore(watch, occasionNow, () => null);

// 선물은 하루에 한 번만 저절로 열림
const SEEN = "pairy-gift-seen";
export function firstGift(id: string) {
  const key = `${kstDate()} ${id}`;
  try {
    if (localStorage.getItem(SEEN) === key) return false;
    localStorage.setItem(SEEN, key);
    return true;
  } catch {
    return false;
  }
}

// 열어 봤거나 "오늘은 그만 보기"를 누르면 그날은 홈에도 안 보임
const DONE = "pairy-gift-done";
let done: string | null = null;
const doneKey = (id: string) => `${kstDate()} ${id}`;
const readDone = () => {
  if (done === null)
    try {
      done = localStorage.getItem(DONE) ?? "";
    } catch {
      done = "";
    }
  return done;
};
export function setGiftDone(id: string, v = true) {
  done = v ? doneKey(id) : "";
  try {
    localStorage.setItem(DONE, done);
  } catch {
    /* 이번만 */
  }
  watchers.forEach((f) => f());
}
export const useGiftDone = (id: string | undefined) => useSyncExternalStore(watch, () => !!id && readDone() === doneKey(id), () => true);
