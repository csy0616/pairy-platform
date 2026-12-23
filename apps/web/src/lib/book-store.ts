"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_BOOK, normalizeBook, type BookPrefs } from "./book";

const KEY = "pairy-diary-book";
let now: BookPrefs | null = null;
const watchers = new Set<() => void>();
function read(): BookPrefs {
  if (now) return now;
  try {
    now = normalizeBook(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    now = DEFAULT_BOOK;
  }
  return now;
}
export function setBook(patch: Partial<BookPrefs>) {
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
export const useBook = () => useSyncExternalStore(watch, read, () => DEFAULT_BOOK);
