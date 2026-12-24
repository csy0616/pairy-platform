"use client";

// 앱 안에서 지나온 길. 뒤로 가기가 엉뚱한 곳(홈 · 앱 밖)이 아니라 정말로 앞에 있던 화면으로 가게

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const KEY = "pairy-trail";
const read = (): string[] => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
};
const write = (l: string[]) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(l.slice(-40)));
  } catch {
    /* 무시 */
  }
};
/** 뒤로 간 것이면 하나 빼고, 앞으로 간 것이면 하나 쌓음 */
export const walk = (list: string[], to: string, back: boolean) => {
  if (list.at(-1) === to) return list;
  if (!back) return [...list, to];
  const at = list.lastIndexOf(to);
  return at < 0 ? [to] : list.slice(0, at + 1);
};

let popped = false;
export function Trail() {
  const path = usePathname();
  useEffect(() => {
    const pop = () => (popped = true);
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    write(walk(read(), path, popped));
    popped = false;
  }, [path]);
  return null;
}
/** 바로 앞에 있던 화면. 링크로 바로 열었으면 null */
export const cameFrom = () => read().at(-2) ?? null;
