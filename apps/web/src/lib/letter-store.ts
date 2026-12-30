"use client";

import { useSyncExternalStore } from "react";
import { LETTER_DEFAULT, normalizeLetter, type LetterPrefs } from "./letter";

const KEY = "pairy-letter";
const SEEN = "pairy-letter-seen";
let now: LetterPrefs | null = null;
const watchers = new Set<() => void>();

function read(): LetterPrefs {
  if (now) return now;
  try {
    now = normalizeLetter(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    now = LETTER_DEFAULT;
  }
  return now;
}
export function setLetterPrefs(patch: Partial<LetterPrefs>) {
  now = { ...read(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(now));
  } catch {
    /* 이번 방문만 */
  }
  watchers.forEach((f) => f());
}
const watch = (f: () => void) => {
  watchers.add(f);
  return () => void watchers.delete(f);
};
export const useLetterPrefs = () => useSyncExternalStore(watch, read, () => LETTER_DEFAULT);

const seenList = (): string[] => {
  try {
    const l = JSON.parse(localStorage.getItem(SEEN) ?? "[]");
    return Array.isArray(l) ? l : [];
  } catch {
    return [];
  }
};
export const letterSeen = (id: string) => seenList().includes(id);
export function markLetter(id: string) {
  try {
    localStorage.setItem(SEEN, JSON.stringify([...seenList().filter((x) => x !== id), id].slice(-300)));
  } catch {
    /* 다음에 한 번 더 나옴 */
  }
}
