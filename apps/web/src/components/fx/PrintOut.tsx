"use client";

// 사진이 기계에서 나오는 장면: 롤러에 걸리듯 조금씩 밀려 나오며 앞으로 말리고, 다 나오면 툭 떨어져 펴짐
//   기계는 3D 그림 두 장(뒤판 · 덮개, docs/props-3d/slot.py)이고 사진은 그 사이로 지나감. 사진은 가로로 나눈 조각을 이어 붙여 정말로 휨

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { vibrate } from "@/lib/device";
import { reducedMotion, sfx } from "@/lib/sfx";
import { cx } from "@/components/ui";

const SECONDS = 2.6;
const STRIPS = 10;

function Sheet({ src }: { src: string }) {
  let node: ReactNode = null;
  for (let k = STRIPS - 1; k >= 0; k--)
    node = (
      <span className="print-strip" data-first={k === 0 || undefined} style={{ "--at": `${(k / (STRIPS - 1)) * 100}%` } as CSSProperties}>
        <i style={{ backgroundImage: `url(${src})` }} />
        {node}
      </span>
    );
  return node;
}

export function PrintOut({ src, alt, aspect, maxHeight = "46dvh", onDone }: { src: string; alt: string; aspect: number; maxHeight?: string; onDone?: () => void }) {
  const [out, setOut] = useState(false);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const still = reducedMotion();
    if (!still) sfx.printer(SECONDS - 0.3);
    const t = setTimeout(
      () => {
        setOut(true);
        if (!still) {
          sfx.snap();
          vibrate(30);
        }
        done.current?.();
      },
      still ? 0 : SECONDS * 1000,
    );
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="printer mx-auto" style={{ width: `clamp(250px, calc(${maxHeight} * ${aspect} / 0.74), 100%)` }}>
      <div aria-hidden className="printer-box">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/props/slot.webp" alt="" />
        <span className="printer-lcd">
          <span key={String(out)} className="shelf-word">
            {out ? "다 나왔어요" : "인화하는 중"}
          </span>
          {!out && <b />}
        </span>
        <i data-on={!out || undefined} />
      </div>
      <div className="printer-path">
        <div role="img" aria-label={alt} className={cx("printer-paper", out && "is-out")} style={{ aspectRatio: aspect, width: `min(74%, calc(${maxHeight} * ${aspect}))` }}>
          <span aria-hidden className="print-shadow" />
          <Sheet src={src} />
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/props/slot-hood.webp" alt="" className="printer-hood" />
    </div>
  );
}
