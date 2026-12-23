"use client";

import { useState } from "react";

const MAX = 30;
/** 되돌리기 · 다시 하기. now 는 지금 모습, restore 는 예전 모습으로 바꾸는 일 */
export function useHistory<T>(now: T, restore: (t: T) => void) {
  const [past, setPast] = useState<T[]>([]);
  const [next, setNext] = useState<T[]>([]);
  return {
    /** 바꾸기 직전에 부름 */
    push: () => {
      setPast((p) => [...p.slice(1 - MAX), now]);
      setNext([]);
    },
    undo: past.length
      ? () => {
          setPast(past.slice(0, -1));
          setNext([...next, now]);
          restore(past[past.length - 1]);
        }
      : null,
    redo: next.length
      ? () => {
          setNext(next.slice(0, -1));
          setPast([...past, now]);
          restore(next[next.length - 1]);
        }
      : null,
    reset: () => {
      setPast([]);
      setNext([]);
    },
  };
}
