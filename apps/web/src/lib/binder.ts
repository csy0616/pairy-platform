"use client";

import { useSyncExternalStore } from "react";

// 바인더 한 면 = 2칸 × 3줄 포켓. 가로 카드(학생증)는 한 줄을 혼자 씀

export const BINDER_COVERS = {
  leather: { label: "핑크 레더", swatch: "linear-gradient(135deg,#efc3c9,#dba4ae)", charm: null },
  dot: { label: "레이스 도트", swatch: "radial-gradient(circle,#1d1a1e 22%,transparent 24%) 0 0/12px 12px,#fff", charm: "chromeribbon" },
  pearl: { label: "진주 리본", swatch: "repeating-linear-gradient(90deg,#fbdbe4 0 5px,#f3aec2 5px 7px,#fff3f6 7px 11px)", charm: "jellyribbon" },
  mono: { label: "모노 메탈", swatch: "linear-gradient(90deg,transparent 47%,#6d6f73 47% 53%,transparent 53%),linear-gradient(#17181a,#17181a) center/78% 74% no-repeat,linear-gradient(115deg,#e9eaec,#b4b6ba 45%,#dcdde0 60%,#a3a5aa)", charm: null },
} as const;
export type BinderCover = keyof typeof BINDER_COVERS;

export const ROWS = 3;
export type BinderRow<T> = { wide: boolean; items: (T | null)[] };

/** 순서대로 포켓에 꽂기. 돌려주는 건 면(page)들이고, 두 면씩 펼쳐 보여 줌 (항상 짝수 면) */
export function binderPages<T>(items: T[], isWide: (t: T) => boolean): BinderRow<T>[][] {
  const rows: BinderRow<T>[] = [];
  for (const it of items) {
    const last = rows[rows.length - 1];
    if (isWide(it)) rows.push({ wide: true, items: [it] });
    else if (last && !last.wide && last.items[1] === null) last.items[1] = it;
    else rows.push({ wide: false, items: [it, null] });
  }
  const pages: BinderRow<T>[][] = [];
  const count = Math.max(2, Math.ceil(rows.length / ROWS / 2) * 2);
  for (let p = 0; p < count; p++) pages.push(Array.from({ length: ROWS }, (_, i) => rows[p * ROWS + i] ?? { wide: false, items: [null, null] }));
  return pages;
}
/** 이 카드가 몇 번째로 펼친 면에 있는지 */
export const spreadOf = <T,>(pages: BinderRow<T>[][], match: (t: T) => boolean) =>
  Math.max(0, Math.floor(pages.findIndex((p) => p.some((r) => r.items.some((x) => x !== null && match(x)))) / 2));

// 고른 커버는 이 기기에만 저장 (바인더 · 다이어리가 같이 씀)
const COVER_KEY = "pairy-binder-cover";
const watchers = new Set<() => void>();
let chosen: BinderCover | null = null;
const read = (): BinderCover => {
  if (chosen) return chosen;
  try {
    const old = localStorage.getItem(COVER_KEY) ?? "";
    const v = old === "heart" ? "mono" : old; // 하트 러브 자리에 모노 메탈
    chosen = v in BINDER_COVERS ? (v as BinderCover) : "leather";
  } catch {
    chosen = "leather";
  }
  return chosen;
};
const watch = (f: () => void) => {
  watchers.add(f);
  return () => watchers.delete(f);
};
const pick = (v: BinderCover) => {
  chosen = v;
  try {
    localStorage.setItem(COVER_KEY, v);
  } catch {
    /* 저장이 안 되면 이번만 */
  }
  watchers.forEach((f) => f());
};
export const useBinderCover = () => [useSyncExternalStore(watch, read, () => "leather" as const), pick] as const;
