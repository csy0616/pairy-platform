"use client";

// 촬영 화면의 카메라 몸체. 고른 것은 이 기기에만 저장하고, 안 골랐으면 테마에 맞춤

import { useSyncExternalStore } from "react";
import type { ThemeId } from "@/lib/theme";
import { useActiveDark, useActiveTheme } from "@/lib/theme-store";
import type { FrontColor } from "./front";

/** front = 프레임 색을 안 골랐을 때 어울리는 색 */
export const CAMERA_SKINS = {
  cubic: { label: "핑크 큐빅", dot: "url(/devices/pave.webp) 0 0 / 190px", front: "pink" },
  cubicaqua: { label: "아쿠아 큐빅", dot: "url(/devices/pave-aqua.webp) 0 0 / 190px", front: "blue" },
  silver: { label: "실버 새틴", dot: "linear-gradient(135deg, #fdfdfe, #b9b9c1 45%, #ececf0 70%, #a9a9b2)", front: "white" },
  white: { label: "펄 화이트", dot: "linear-gradient(135deg, #fff, #ece8ea 60%, #fbf9fa)", front: "white" },
  pink: { label: "로즈 메탈", dot: "linear-gradient(135deg, #ffe3e8, #eda9b6 45%, #fbcdd5 70%, #d98e9d)", front: "pink" },
  black: { label: "블랙 레더", dot: "#26242a", front: "black" },
  puri: { label: "프리쿠라", dot: "#e0246f", front: "pink" },
} as const satisfies Record<string, { label: string; dot: string; front: FrontColor }>;
export type CameraSkin = keyof typeof CAMERA_SKINS;

/** 테마에 맞는 카메라. 모노는 보석 없는 펄 화이트, 밤 다크 모드면 블랙 레더 */
export const themeSkin = (theme: ThemeId, dark: boolean): CameraSkin => (theme === "mono" ? (dark ? "black" : "white") : theme === "fairy" ? "cubicaqua" : "cubic");

const KEY = "pairy-camera-skin";
const watchers = new Set<() => void>();
let chosen: CameraSkin | null | undefined;
const read = () => {
  if (chosen !== undefined) return chosen;
  try {
    const v = localStorage.getItem(KEY) ?? "";
    chosen = v in CAMERA_SKINS ? (v as CameraSkin) : null;
  } catch {
    chosen = null;
  }
  return chosen;
};
const watch = (f: () => void) => {
  watchers.add(f);
  return () => {
    watchers.delete(f);
  };
};
/** null 이면 다시 테마에 맞춤 */
export const setCameraSkin = (v: CameraSkin | null) => {
  chosen = v;
  try {
    if (v) localStorage.setItem(KEY, v);
    else localStorage.removeItem(KEY);
  } catch {
    /* 저장이 안 되면 이번만 */
  }
  watchers.forEach((f) => f());
};
export function useCameraSkin() {
  const picked = useSyncExternalStore(watch, read, () => null);
  const auto = themeSkin(useActiveTheme(), useActiveDark());
  return { skin: picked ?? auto, picked, auto };
}
