"use client";

// 그려서 만드는 종이 (메모 · 폴더 · 영수증 · 티켓) 를 화면에

import { useEffect, useRef } from "react";
import { MEMOS, type Memo } from "@/lib/memo";
import { memoCanvas } from "@/lib/memo-draw";
import { slipAspect, slipCanvas, type DaySlip, type SlipForm } from "@/lib/receipt-draw";
import type { MemoTint } from "@/lib/memo";

/** 한 장 그리고 화면을 한 번 쉬게 해서, 여러 장을 고르는 동안에도 스크롤이 멈추지 않게 */
let line: Promise<unknown> = Promise.resolve();
function inTurn(make: () => Promise<HTMLCanvasElement>) {
  const next = line.then(() => new Promise((r) => setTimeout(r))).then(make);
  line = next.catch(() => {});
  return next;
}
const drawn = new Map<string, Promise<HTMLCanvasElement>>();
function once(key: string, make: () => Promise<HTMLCanvasElement>) {
  const hit = drawn.get(key);
  if (hit) return hit;
  if (drawn.size > 80) drawn.delete(drawn.keys().next().value!); // 글을 고치는 동안 쌓이지 않게
  const p = inTurn(make).catch((e) => (drawn.delete(key), Promise.reject(e)));
  drawn.set(key, p);
  return p;
}
const SHADOW = "drop-shadow(0 1px 1px rgb(30 22 30 / 0.16)) drop-shadow(0 4px 9px rgb(30 22 30 / 0.16))";

function PaperCanvas({ id, aspect, width, make }: { id: string; aspect: number; width: string; make: () => Promise<HTMLCanvasElement> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(make);
  useEffect(() => {
    latest.current = make;
  });
  useEffect(() => {
    let alive = true;
    // 처음은 바로, 글을 고치는 동안은 잠깐 멈췄을 때
    const wait = setTimeout(
      () => {
        once(id, () => latest.current())
          .then((c) => {
            const to = ref.current;
            if (!alive || !to) return;
            to.width = c.width; // 크기를 바꾸면 앞 그림도 지워짐
            to.height = c.height;
            to.getContext("2d")?.drawImage(c, 0, 0);
          })
          .catch(() => {});
      },
      (ref.current?.width ?? 1) > 1 && !drawn.has(id) ? 140 : 0,
    );
    return () => {
      alive = false;
      clearTimeout(wait);
    };
  }, [id]);
  return <canvas ref={ref} width={1} height={1} className="block max-w-none" style={{ width, aspectRatio: aspect, filter: SHADOW }} />;
}

export function MemoView({ memo, width, px = 760 }: { memo: Memo; width: string; px?: number }) {
  const { style, tint, title, text } = memo;
  return <PaperCanvas id={JSON.stringify([px, style, tint, title, text])} aspect={MEMOS[style].aspect} width={width} make={() => memoCanvas(memo, px)} />;
}
export function SlipView({ slip, form, tint, width, px = 760 }: { slip: DaySlip; form: SlipForm; tint: MemoTint; width: string; px?: number }) {
  return <PaperCanvas id={JSON.stringify([px, form, tint, slip])} aspect={slipAspect(slip, form)} width={width} make={() => slipCanvas(slip, form, tint, px)} />;
}
