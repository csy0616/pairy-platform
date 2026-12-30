"use client";

// 사진이 금속 출구에서 나오는 장면: 롤러에 걸리듯 조금씩 밀려 나오고, 다 나오면 툭 떨어짐

import { useEffect, useRef, useState } from "react";
import { vibrate } from "@/lib/device";
import { reducedMotion, sfx } from "@/lib/sfx";
import { cx } from "@/components/ui";

const SECONDS = 2.6;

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
    <div className="printer mx-auto" style={{ width: `min(100%, calc(${maxHeight} * ${aspect} + 88px))` }}>
      <div aria-hidden className="printer-plate">
        <b>PHOTO BOOTH</b>
        <i data-on={!out || undefined} />
      </div>
      <div className="printer-path">
        <div className={cx("printer-paper", out && "is-out")} style={{ aspectRatio: aspect }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} />
          <span aria-hidden className="printer-gloss" />
        </div>
      </div>
    </div>
  );
}
