"use client";

// 프로필 사진 · 내가 저장한 이름을 앱 전체의 동그라미(Avatar)에 넣는 저장소
//   화면마다 사진 주소를 넘기지 않아도 <Avatar id=…> 가 알아서 찾음

import { useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import type { Person } from "@/lib/types";

let people = new Map<string, Person>();
let loadedAt = 0;
let loading: Promise<void> | null = null;
const subs = new Set<() => void>();
const EMPTY = new Map<string, Person>();
const FRESH_MS = 40 * 60_000; // 사진 주소는 한 시간 뒤에 닫히므로 그 전에 새로

export function loadPeople(force = false): Promise<void> {
  if (!force && Date.now() - loadedAt < FRESH_MS) return Promise.resolve();
  loading ??= api
    .listPeople()
    .then((list) => {
      people = new Map(list.map((p) => [p.user_id, p]));
      loadedAt = Date.now();
      subs.forEach((f) => f());
    })
    .catch(() => {}) // 사진을 못 불러와도 첫 글자 동그라미로 충분
    .finally(() => {
      loading = null;
    });
  return loading;
}

/** 로그아웃하면 다른 계정에 남지 않게 비움 */
export function clearPeople() {
  if (!people.size && !loadedAt) return;
  people = new Map();
  loadedAt = 0;
  subs.forEach((f) => f());
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
export const usePeople = () =>
  useSyncExternalStore(
    subscribe,
    () => people,
    () => EMPTY,
  );

/** 내가 저장한 사진이 먼저, 없으면 본인이 올린 프로필 사진 */
export function useAvatarUrl(id?: string) {
  const p = usePeople().get(id ?? "");
  return p?.note_photo_url ?? p?.avatar_url ?? null;
}
