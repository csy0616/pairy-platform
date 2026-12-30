"use client";

import { useSyncExternalStore } from "react";
import { BG_PHOTO_KEY, DEFAULT_PREFS, THEME_KEY, isDark, normalizePrefs, type ThemeId, type ThemePrefs } from "./theme";

let current: ThemePrefs | null = null;
let famTheme: ThemeId | null = null; // 그룹 화면을 보는 동안만
const listeners = new Set<() => void>();

function read(): ThemePrefs {
  if (current) return current;
  try {
    current = normalizePrefs(JSON.parse(localStorage.getItem(THEME_KEY) ?? "null"));
  } catch {
    current = DEFAULT_PREFS;
  }
  return current;
}

/** 지금 설정을 <html> 에 적용 */
export function applyTheme() {
  const p = read();
  const theme = famTheme && p.useFamTheme ? famTheme : p.theme;
  const d = document.documentElement;
  d.dataset.theme = theme;
  // 그룹 테마로 보는 동안에는 내 배경 대신 그 테마의 기본 배경
  if (p.bg === "auto" || theme !== p.theme) delete d.dataset.bg;
  else d.dataset.bg = p.bg;
  if (isDark({ ...p, theme }, new Date().getHours())) d.dataset.dark = "1";
  else delete d.dataset.dark;
  let photo: string | null = null;
  try {
    photo = p.bg === "photo" ? localStorage.getItem(BG_PHOTO_KEY) : null;
  } catch {
    /* 저장소 막힘 */
  }
  if (photo) d.style.setProperty("--bg-photo", `url("${photo}")`);
  else d.style.removeProperty("--bg-photo");
  listeners.forEach((l) => l());
}

export function setThemePrefs(patch: Partial<ThemePrefs>) {
  current = { ...read(), ...patch };
  try {
    localStorage.setItem(THEME_KEY, JSON.stringify(current));
  } catch {
    /* 저장이 막혀도 이번 방문 동안은 적용 */
  }
  applyTheme();
}

/** 배경 사진 저장 (이미 줄인 JPEG data URL). 용량이 넘으면 false */
export function setBackgroundPhoto(dataUrl: string) {
  try {
    localStorage.setItem(BG_PHOTO_KEY, dataUrl);
  } catch {
    return false;
  }
  setThemePrefs({ bg: "photo" });
  return true;
}

export function setFamTheme(theme: ThemeId | null) {
  famTheme = theme;
  applyTheme();
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export const useThemePrefs = () => useSyncExternalStore(subscribe, read, () => DEFAULT_PREFS);
/** 모노 테마의 밤 다크 모드가 켜져 있는지 */
export const useActiveDark = () => useSyncExternalStore(subscribe, () => document.documentElement.dataset.dark === "1", () => false);
/** 지금 화면에 실제로 보이는 테마 (그룹 테마 포함) */
export const useActiveTheme = (): ThemeId =>
  useSyncExternalStore(
    subscribe,
    () => (document.documentElement.dataset.theme as ThemeId | undefined) ?? DEFAULT_PREFS.theme,
    () => DEFAULT_PREFS.theme,
  );
