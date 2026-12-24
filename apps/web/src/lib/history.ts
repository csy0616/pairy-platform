"use client";

import { useRef, useState } from "react";

const MAX = 100;
const SAME = 900; // 이어서 끌거나 쓰는 동안은 한 단계로 (ms)

/** 되돌리기 · 다시 하기 · 아무 단계로나 가기. now 는 지금 모습, restore 는 다른 모습으로 바꾸는 일, say 는 두 모습 사이에 한 일의 이름 */
export function useHistory<T>(now: T, restore: (t: T) => void, say?: (before: T, after: T) => string) {
  const [past, setPast] = useState<T[]>([]);
  const [next, setNext] = useState<T[]>([]); // 맨 끝이 바로 다음
  const last = useRef<{ key: string; at: number } | null>(null);
  const jump = (to: number) => {
    const all = [...past, now, ...[...next].reverse()];
    if (to === past.length || !(to in all)) return;
    last.current = null;
    setPast(all.slice(0, to));
    setNext(all.slice(to + 1).reverse());
    restore(all[to]);
  };
  const all = [...past, now, ...[...next].reverse()];
  return {
    /** 바꾸기 직전에 부름. key 가 같은 일이 이어지면 (끌기 · 글자 쓰기) 한 단계로 침 */
    push: (key?: string) => {
      const at = Date.now();
      const same = !!key && last.current?.key === key && at - last.current.at < SAME;
      last.current = key ? { key, at } : null;
      if (same) return;
      setPast((p) => [...p.slice(1 - MAX), now]);
      setNext([]);
    },
    undo: past.length ? () => jump(past.length - 1) : null,
    redo: next.length ? () => jump(past.length + 1) : null,
    /** 한 일의 이름들. n번째 일을 한 뒤의 모습은 jump(n + 1), 처음은 jump(0) */
    steps: say ? all.slice(1).map((v, i) => say(all[i], v)) : [],
    at: past.length,
    jump,
    reset: () => {
      last.current = null;
      setPast([]);
      setNext([]);
    },
  };
}
export type Steps = Pick<ReturnType<typeof useHistory>, "undo" | "redo" | "steps" | "at" | "jump">;
