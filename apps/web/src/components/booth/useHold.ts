"use client";

import { useEffect, useRef, useState } from "react";

const HOLD = 480;
const SLOP = 9;

/**
 * 한 자리를 꾹 누르기. 누르는 동안 pressing 에 그 자리(판의 0~1)가 들어가고, 다 누르면 onHold.
 * 그 아래의 끌기 · 펜은 없던 일로 돌림
 */
export function useHold(on: boolean, onHold: (at: { x: number; y: number }) => void) {
  const [pressing, setPressing] = useState<{ x: number; y: number } | null>(null);
  const wait = useRef<{ timer: ReturnType<typeof setTimeout>; show: ReturnType<typeof setTimeout>; id: number; x: number; y: number } | null>(null);
  const stop = () => {
    if (!wait.current) return;
    clearTimeout(wait.current.timer);
    clearTimeout(wait.current.show);
    wait.current = null;
    setPressing(null);
  };
  useEffect(() => stop, []);
  return {
    pressing,
    bind: {
      onPointerDownCapture: (e: React.PointerEvent<HTMLElement>) => {
        if (wait.current) return stop(); // 두 손가락은 돌리기 · 크기
        if (!on || e.button) return;
        const target = e.target as HTMLElement;
        if (target.closest("button, [data-frame], .deco-grip")) return;
        const r = e.currentTarget.getBoundingClientRect();
        const at = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
        const { pointerId } = e;
        wait.current = {
          id: pointerId,
          x: e.clientX,
          y: e.clientY,
          show: setTimeout(() => setPressing(at), 130),
          timer: setTimeout(() => {
            stop();
            target.dispatchEvent(new PointerEvent("pointercancel", { pointerId, bubbles: true }));
            onHold(at);
          }, HOLD),
        };
      },
      onPointerMoveCapture: (e: React.PointerEvent) => {
        const w = wait.current;
        if (w && e.pointerId === w.id && Math.hypot(e.clientX - w.x, e.clientY - w.y) > SLOP) stop();
      },
      onPointerUpCapture: stop,
      onPointerCancelCapture: stop,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(), // 길게 누르면 뜨는 "이미지 저장" 메뉴
    },
  };
}
