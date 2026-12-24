"use client";

// 날짜가 바뀌면 그 사이 날짜만큼 종이가 촤라락 넘어가다가 멈춤 (다이어리 · 그룹 스티커북)
//   children 은 지금 날짜의 종이. 떠나는 종이는 마지막 모습 그대로 넘어감

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { weekdayLabel } from "@/lib/date";
import { vibrate } from "@/lib/device";
import { leavesBetween } from "@/lib/diary";
import { reducedMotion, sfx, warmSounds } from "@/lib/sfx";

type Flip = { n: number; back: boolean; old: ReactNode; days: string[]; at: number[]; len: number };

/** 처음에는 빠르게 겹쳐서, 끝으로 갈수록 천천히 */
function timing(k: number) {
  const span = k === 1 ? 0 : Math.min(1700, 190 * k);
  return Array.from({ length: k }, (_, i) => (k === 1 ? 0 : Math.round(span * (i / (k - 1)) ** 1.7)));
}

export function PageFlip({ day, children, onDone }: { day: string; children: ReactNode; onDone?: () => void }) {
  const seen = useRef({ day, node: children });
  const [flip, setFlip] = useState<Flip | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    // 첫 장부터 소리가 나게 미리 받아 둠
    addEventListener("pointerdown", warmSounds, { once: true });
    return () => removeEventListener("pointerdown", warmSounds);
  }, []);

  useLayoutEffect(() => {
    done.current = onDone;
    const from = seen.current;
    seen.current = { day, node: children };
    if (from.day === day) return;
    if (reducedMotion()) return done.current?.();
    const days = leavesBetween(from.day, day);
    const at = timing(days.length);
    // 화면에 그려지기 전에 떠나는 종이로 덮음
    setFlip((f) => ({ n: (f?.n ?? 0) + 1, back: day < from.day, old: from.node, days, at, len: days.length === 1 ? 640 : 560 }));
  }, [day, children, onDone]);

  useEffect(() => {
    if (!flip) return;
    // 여러 장이 넘어가도 소리는 마지막 장에 한 번
    const ts = flip.at.map((t, i) =>
      setTimeout(() => {
        if (i === flip.at.length - 1) sfx.page();
        vibrate(8);
      }, t),
    );
    ts.push(
      setTimeout(() => {
        setFlip((f) => (f?.n === flip.n ? null : f));
        done.current?.();
      }, flip.at.at(-1)! + flip.len + 30),
    );
    return () => ts.forEach(clearTimeout);
  }, [flip]);

  const k = flip?.days.length ?? 0;
  return (
    <div className="pf" data-on={flip ? "" : undefined}>
      <span aria-hidden className="pf-stack" />
      <div className="pf-base" inert={!!flip}>
        {flip?.back ? flip.old : children}
      </div>
      {flip?.days.map((d, i) => {
        // 앞으로: 첫 장 앞면이 떠나는 종이. 뒤로: 마지막 장 앞면이 도착하는 종이
        const face = flip.back ? i === k - 1 && children : i === 0 && flip.old;
        const shown = flip.back ? leafDay(flip.days, i, day) : d;
        return (
          <div key={`${flip.n}-${i}`} aria-hidden inert className="pf-leaf" data-back={flip.back || undefined} style={{ zIndex: flip.back ? 20 + i : 40 - i, "--at": `${flip.at[i]}ms`, "--len": `${flip.len}ms` } as CSSProperties}>
            <div className="pf-face">
              {face || (
                <span className="pf-date">
                  <b>{Number(shown.slice(8))}</b>
                  {Number(shown.slice(5, 7))}월 · {weekdayLabel(shown)}
                </span>
              )}
              <i className="pf-shade" />
            </div>
            <div className="pf-face pf-rear" />
          </div>
        );
      })}
    </div>
  );
}
/** 뒤로 갈 때는 도착할 날짜 쪽으로 한 장씩 덮임 */
const leafDay = (days: string[], i: number, to: string) => days[i + 1] ?? to;
