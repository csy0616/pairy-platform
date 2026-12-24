"use client";

import { useCallback, useEffect, useRef } from "react";

const guarded = () => !!window.history.state?.guard;

/**
 * 꾸미는 화면의 뒤로 가기. 폰의 뒤로 가기도 화면 속 화살표도 같은 길로 옴
 *   ask 가 true 면 이 화면에서 한 단계만 물러난 것, false 면 leave 를 불러 나감
 */
export function useStepGuard(ask: () => boolean, leave: () => void) {
  const latest = useRef({ ask, leave });
  const leaving = useRef(false);
  const tidy = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    latest.current = { ask, leave };
  });
  useEffect(() => {
    clearTimeout(tidy.current);
    leaving.current = false;
    const path = window.location.pathname;
    const here = () => window.location.pathname === path;
    const arm = () => !guarded() && window.history.pushState({ guard: true }, "", window.location.href);
    arm();
    const pop = () => {
      if (!here() || guarded()) return;
      if (!leaving.current && latest.current.ask()) return void arm();
      leaving.current = false;
      latest.current.leave();
    };
    window.addEventListener("popstate", pop);
    return () => {
      window.removeEventListener("popstate", pop);
      // 화면은 그대로인데 꾸미기만 끝난 경우: 쌓아 둔 기록을 치움
      tidy.current = setTimeout(() => here() && guarded() && window.history.back(), 0);
    };
  }, []);
  return {
    back: useCallback(() => (guarded() ? window.history.back() : latest.current.leave()), []),
    exit: useCallback(() => {
      leaving.current = true;
      if (guarded()) window.history.back();
      else latest.current.leave();
    }, []),
  };
}
