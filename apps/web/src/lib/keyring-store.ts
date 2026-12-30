"use client";

// 페어리 키링 모양. 고른 것은 이 기기에만 저장하고, 안 골랐으면 테마에 맞춤

import { useSyncExternalStore } from "react";
import type { ThemeId } from "./theme";
import { useActiveTheme } from "./theme-store";

export const KEYRINGS = { heart: "오로라 하트", orb: "오로라 구슬", compact: "변신 콤팩트", jelly: "젤리 구름", moon: "크롬 달빛", perfume: "요정 향수병" } as const;
export type KeyringId = keyof typeof KEYRINGS;
export const KEYRING_IDS = Object.keys(KEYRINGS) as KeyringId[];

/** 테마에 어울리는 키링 */
const BY_THEME: Partial<Record<ThemeId, KeyringId>> = { fairy: "orb", mono: "moon", dream: "jelly", gyaru: "compact" };
export const themeKeyring = (theme: ThemeId): KeyringId => BY_THEME[theme] ?? "heart";

const KEY = "pairy-keyring-shape";
const watchers = new Set<() => void>();
let chosen: KeyringId | null | undefined;
const read = () => {
  if (chosen !== undefined) return chosen;
  try {
    const v = localStorage.getItem(KEY) ?? "";
    chosen = v in KEYRINGS ? (v as KeyringId) : null;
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
export const setKeyring = (v: KeyringId | null) => {
  chosen = v;
  try {
    if (v) localStorage.setItem(KEY, v);
    else localStorage.removeItem(KEY);
  } catch {
    /* 저장이 안 되면 이번만 */
  }
  watchers.forEach((f) => f());
};
export function useKeyring() {
  const picked = useSyncExternalStore(watch, read, () => null);
  const auto = themeKeyring(useActiveTheme());
  return { keyring: picked ?? auto, picked, auto };
}
