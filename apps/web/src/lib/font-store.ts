"use client";

// 내 글씨체 목록. 테마처럼 이 기기에만 저장

import { useSyncExternalStore } from "react";
import { FONT_DEFAULT, normalizeFonts, type FontPrefs } from "./font-prefs";

const KEY = "pairy-fonts";
let now: FontPrefs | null = null;
const watchers = new Set<() => void>();

function read(): FontPrefs {
  if (now) return now;
  try {
    now = normalizeFonts(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    now = FONT_DEFAULT;
  }
  return now;
}
export function changeFonts(f: (p: FontPrefs) => FontPrefs) {
  now = f(read());
  try {
    localStorage.setItem(KEY, JSON.stringify(now));
  } catch {
    /* 이번 방문만 */
  }
  watchers.forEach((w) => w());
}
const watch = (f: () => void) => {
  watchers.add(f);
  return () => void watchers.delete(f);
};
export const useFontPrefs = () => useSyncExternalStore(watch, read, () => FONT_DEFAULT);
export const readFontPrefs = read;
