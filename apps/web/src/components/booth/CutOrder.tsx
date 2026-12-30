"use client";

// 찍은 컷 순서 바꾸기: 끌어서 다른 컷 위에 놓거나, 두 컷을 차례로 누르면 자리가 바뀜

import { useRef, useState } from "react";
import { vibrate } from "@/lib/device";
import { cx } from "@/components/ui";

export function CutOrder({ urls, aspect, size, onSwap }: { urls: string[]; aspect: number; size: number; onSwap: (a: number, b: number) => void }) {
  const [held, setHeld] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ i: number; x: number; y: number; over: number | null } | null>(null);
  const from = useRef({ x: 0, y: 0 });
  const swap = (a: number, b: number) => {
    vibrate(15);
    setHeld(null);
    onSwap(a, b);
  };
  const tap = (i: number) => {
    if (held === null) setHeld(i);
    else if (held === i) setHeld(null);
    else swap(held, i);
  };
  /** 손가락 밑에 있는 컷 (끌고 있는 것 빼고) */
  const under = (x: number, y: number, me: number) => {
    for (const el of document.elementsFromPoint(x, y)) {
      const v = el.closest<HTMLElement>("[data-cut]")?.dataset.cut;
      if (v !== undefined && Number(v) !== me) return Number(v);
    }
    return null;
  };
  return (
    <ol className="flex justify-center gap-2">
      {urls.map((url, i) => {
        const moving = drag?.i === i;
        return (
          <li key={url}>
            <button
              data-cut={i}
              aria-label={held === null ? `${i + 1}번째 컷 옮기기` : held === i ? `${i + 1}번째 컷 고름, 취소` : `${held + 1}번째 컷과 ${i + 1}번째 컷 바꾸기`}
              aria-pressed={held === i}
              className={cx("relative block touch-none overflow-hidden rounded-[6px] select-none", moving ? "z-10 scale-110 shadow-[0_8px_16px_rgb(28_28_34/0.35)]" : "transition-transform", (held === i || drag?.over === i) && "ring-[3px] ring-(--t-accent)")}
              style={{ height: size, aspectRatio: aspect, translate: moving ? `${drag.x}px ${drag.y}px` : undefined }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                from.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerMove={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const [x, y] = [e.clientX - from.current.x, e.clientY - from.current.y];
                if (drag || Math.hypot(x, y) > 8) setDrag({ i, x, y, over: under(e.clientX, e.clientY, i) });
              }}
              onPointerUp={() => {
                if (!drag) return;
                if (drag.over !== null) swap(i, drag.over);
                setTimeout(() => setDrag(null), 0); // 끌고 난 뒤의 click 은 무시하도록 한 박자 늦게
              }}
              onPointerCancel={() => setDrag(null)}
              onClick={() => !drag && tap(i)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" draggable={false} className="pointer-events-none size-full object-cover" />
              <span aria-hidden className="absolute top-1 left-1 flex size-[18px] items-center justify-center rounded-full bg-[#1f1a22]/75 text-[11px] font-bold text-[#fff]">
                {i + 1}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
