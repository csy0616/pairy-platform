"use client";

// 서랍에서 판으로 끌어다 놓기. 폰에서는 잠깐 누르고 있으면 들리고(그 전에는 서랍이 넘어감), 마우스는 바로 끌림

import { useEffect, useRef } from "react";
import { clamp } from "@/lib/booth/deco";
import { vibrate } from "@/lib/device";

export type DropAt = { x: number; y: number };
const HOLD = 180;
const SLOP = 8;

export function useTrayDrag(onDrop: (id: string, at: DropAt) => void) {
  const now = useRef<{ id: string; src: string; x: number; y: number; timer: number; ghost: HTMLImageElement | null; pointer: number } | null>(null);
  const drop = useRef(onDrop);
  const dropped = useRef(false); // 놓은 뒤에 따라오는 click 을 한 번 무시
  useEffect(() => {
    drop.current = onDrop;
  });

  useEffect(() => {
    const lift = () => {
      const d = now.current;
      if (!d || d.ghost) return;
      const img = new Image();
      img.src = d.src;
      img.className = "tray-ghost";
      img.style.translate = `${d.x}px ${d.y}px`;
      document.body.append(img);
      d.ghost = img;
      vibrate(12);
    };
    const end = () => {
      const d = now.current;
      now.current = null;
      if (!d) return;
      clearTimeout(d.timer);
      d.ghost?.remove();
    };
    const move = (e: PointerEvent) => {
      const d = now.current;
      if (!d || e.pointerId !== d.pointer) return;
      const far = Math.hypot(e.clientX - d.x, e.clientY - d.y) > SLOP;
      if (!d.ghost) {
        if (!far) return;
        if (e.pointerType !== "mouse") return end(); // 서랍을 넘기는 중
        lift();
      }
      d.x = e.clientX;
      d.y = e.clientY;
      if (d.ghost) d.ghost.style.translate = `${d.x}px ${d.y}px`;
    };
    const up = (e: PointerEvent) => {
      const d = now.current;
      if (!d || e.pointerId !== d.pointer) return;
      const lifted = !!d.ghost;
      end();
      if (!lifted) return;
      dropped.current = true;
      setTimeout(() => (dropped.current = false), 60);
      const board = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-board]");
      if (!board) return;
      const r = board.getBoundingClientRect();
      drop.current(d.id, { x: clamp((e.clientX - r.left) / r.width, 0, 1), y: clamp((e.clientY - r.top) / r.height, 0, 1) });
    };
    const start = () => lift();
    const hold = (e: TouchEvent) => now.current?.ghost && e.cancelable && e.preventDefault(); // 들고 있는 동안은 화면이 안 넘어가게
    addEventListener("tray-lift", start);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", end);
    document.addEventListener("touchmove", hold, { passive: false });
    return () => {
      end();
      removeEventListener("tray-lift", start);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", end);
      document.removeEventListener("touchmove", hold);
    };
  }, []);

  return (id: string, src: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button) return;
      const timer = e.pointerType === "mouse" ? 0 : window.setTimeout(() => dispatchEvent(new Event("tray-lift")), HOLD);
      now.current = { id, src, x: e.clientX, y: e.clientY, timer, ghost: null, pointer: e.pointerId };
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (!dropped.current) return;
      e.stopPropagation();
      e.preventDefault();
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
}
