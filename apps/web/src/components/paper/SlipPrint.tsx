"use client";

// 영수증이 다 나온 뒤에 펜으로 합계에 동그라미를 침

import { useEffect, useRef } from "react";
import type { MemoTint } from "@/lib/memo";
import { penLoop } from "@/lib/object-draw";
import { slipAspect, slipParts, type DaySlip, type SlipForm } from "@/lib/receipt-draw";
import { vibrate } from "@/lib/device";
import { reducedMotion, sfx } from "@/lib/sfx";

const DRAW_MS = 820;

/** ready 가 되면 긋기 시작. 이미 그은 뒤에 숫자나 색이 바뀌면 그은 채로 다시 그림 */
export function SlipPrint({ slip, form, tint, ready, px }: { slip: DaySlip; form: SlipForm; tint: MemoTint; ready: boolean; px: number }) {
  const paper = useRef<HTMLCanvasElement>(null);
  const ink = useRef<HTMLCanvasElement>(null);
  const drawn = useRef(false);
  const key = JSON.stringify([slip, form, tint, px]);
  const latest = useRef({ slip, form, tint });
  useEffect(() => {
    latest.current = { slip, form, tint };
  });
  useEffect(() => {
    let alive = true;
    let frame = 0;
    const { slip, form, tint } = latest.current;
    slipParts(slip, form, tint, px, false).then(({ canvas, ring }) => {
      const [p, i] = [paper.current, ink.current];
      if (!alive || !p || !i) return;
      for (const c of [p, i]) {
        c.width = canvas.width;
        c.height = canvas.height;
      }
      p.getContext("2d")!.drawImage(canvas, 0, 0);
      const g = i.getContext("2d")!;
      if (!ring || !ready) return;
      const line = (k: number) => {
        g.clearRect(0, 0, i.width, i.height);
        penLoop(g, ring, k);
      };
      if (drawn.current || reducedMotion()) return line(1);
      drawn.current = true;
      sfx.scribble(DRAW_MS / 1000);
      vibrate([20, 60, 20, 60, 30]);
      const from = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - from) / DRAW_MS);
        line(t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
        if (t < 1 && alive) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
    };
  }, [key, ready, px]);
  const cls = "block w-full max-w-none";
  return (
    <div className="relative drop-shadow-[0_4px_9px_rgb(30_22_30/0.2)]" style={{ aspectRatio: slipAspect(slip, form) }}>
      <canvas ref={paper} width={1} height={1} className={cls} style={{ aspectRatio: slipAspect(slip, form) }} />
      <canvas ref={ink} aria-hidden width={1} height={1} className={`${cls} absolute inset-0`} style={{ aspectRatio: slipAspect(slip, form) }} />
    </div>
  );
}
