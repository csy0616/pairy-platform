"use client";

import { useEffect, useRef } from "react";

const atStep = () => !!window.history.state?.step;

/**
 * 한 화면 안에 단계가 있을 때, 뒤로 가기가 화면을 나가지 않고 앞 단계로 가게 함.
 * on 이 켜지면 기록을 하나 쌓고, 뒤로 가면 onBack 을 부름. 단추로 on 을 끄면 쌓은 기록도 같이 치움
 */
export function useBackStep(on: boolean, onBack: () => void) {
  const latest = useRef(onBack);
  const was = useRef(false);
  useEffect(() => {
    latest.current = onBack;
  });
  useEffect(() => {
    if (!on) {
      if (was.current && atStep()) window.history.back();
      was.current = false;
      return;
    }
    was.current = true;
    const path = window.location.pathname;
    if (!atStep()) window.history.pushState({ step: true }, "", window.location.href);
    const pop = () => window.location.pathname === path && !atStep() && latest.current();
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [on]);
}

/** 단계까지 건너뛰어 앞 화면으로 */
export const backOver = () => window.history.go(atStep() ? -2 : -1);
