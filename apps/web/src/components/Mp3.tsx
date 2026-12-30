"use client";

// 막대 MP3. 몸통과 단추를 따로 그려서 단추가 정말로 눌림. 원본 docs/props-3d/bgm.py

import { useEffect, useRef, type ReactNode } from "react";
import { SHELLS, useHit, type Hit, type ShellId } from "@/lib/bgm-store";
import { reducedMotion } from "@/lib/sfx";
import { cx } from "./ui";

/** 화면과 단추의 자리 (몸통에 견준 %): 왼쪽 · 위 · 폭 · 높이 */
const AT = { lcd: [6.2, 19.4, 59.7, 61.1], heart: [71.51, 32.16, 10.97, 39.65], next: [85.16, 19.38, 6.56, 26.87], list: [85.16, 53.3, 6.56, 27.31] } as const;
const box = ([left, top, width, height]: readonly number[]) => ({ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` });

type Act = { label: string; onClick: () => void; pressed?: boolean };
export function Mp3({ shell, on, children, acts, className }: { shell: ShellId; on: boolean; /** 액정 안 */ children: ReactNode; acts?: Record<Hit, Act>; className?: string }) {
  return (
    <span className={cx("mp3", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/bgm/mp3.webp" alt="" draggable={false} className="block w-full" style={{ filter: SHELLS[shell][1] }} />
      <span className="mp3-lcd" style={box(AT.lcd)}>
        {children}
      </span>
      {(["heart", "next", "list"] as const).map((k) => (
        <Key key={k} id={k} act={acts?.[k]} on={on} />
      ))}
    </span>
  );
}

function Key({ id, act, on }: { id: Hit; act?: Act; on: boolean }) {
  const hit = useHit();
  const el = useRef<HTMLSpanElement>(null);
  const seen = useRef(hit.n);
  useEffect(() => {
    if (!act || hit.n === seen.current) return;
    seen.current = hit.n;
    if (hit.key !== id || reducedMotion()) return;
    el.current?.animate([{ transform: "none" }, { transform: "translateY(5%) scale(0.86)", filter: "brightness(0.82)", offset: 0.35 }, { transform: "scale(1.06)", offset: 0.75 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
  }, [hit, id, act]);
  const face = (
    <span ref={el} className="mp3-key">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/bgm/mp3-${id}.webp`} alt="" draggable={false} className="size-full" />
      {id === "heart" && <i aria-hidden className="mp3-mark" data-on={on || undefined} />}
    </span>
  );
  if (!act)
    return (
      <span aria-hidden className="absolute" style={box(AT[id])}>
        {face}
      </span>
    );
  return (
    <button aria-label={act.label} aria-expanded={id === "list" ? !!act.pressed : undefined} onClick={act.onClick} className="mp3-hit" data-key={id} style={box(AT[id])}>
      {face}
    </button>
  );
}

/** 액정에서 흐르는 글자. 짧으면 가만히 있음 */
export function Marquee({ text, className }: { text: string; className?: string }) {
  const long = [...text].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 2 : 1), 0) > 11;
  return (
    <span key={text} className={cx("mp3-line", className)} aria-label={text}>
      <span aria-hidden className={long ? "mp3-run" : "mp3-type"} style={{ animationDuration: long ? `${Math.max(6, text.length * 0.42)}s` : undefined }}>
        {text}
        {long && <span className="pl-[3em]">{text}</span>}
      </span>
    </span>
  );
}

/** 도트 막대 */
export const Bars = ({ on, n = 9 }: { on: boolean; n?: number }) => (
  <span aria-hidden className="mp3-bars" data-on={on || undefined}>
    {Array.from({ length: n }, (_, i) => (
      <i key={i} style={{ animationDuration: `${0.5 + ((i * 37) % 50) / 100}s`, animationDelay: `-${((i * 53) % 90) / 100}s` }} />
    ))}
  </span>
);
