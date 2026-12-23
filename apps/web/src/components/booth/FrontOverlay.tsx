"use client";

import { useEffect, useRef, useState } from "react";
import { FRONT_IDS, drawFront, frontThumb, type FrontColor, type FrontId } from "@/lib/booth/front";
import { cx } from "@/components/ui";

/** 카메라 화면 위에 덮는 사진 프레임. 찍힐 사진과 같은 그림이라 보이는 그대로 나옴 */
export function FrontOverlay({ id, color, aspect }: { id: FrontId; color: FrontColor; aspect: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const [w, h] = aspect > 1 ? [960, 960 / aspect] : [720, 720 / aspect];
    const c = document.createElement("canvas");
    c.width = w;
    c.height = Math.round(h);
    let alive = true;
    // 다 그린 다음 한 번에 바꿔 끼워야 고를 때 깜빡이지 않음
    drawFront(c.getContext("2d")!, id, color, { x: 0, y: 0, w: c.width, h: c.height }).then(() => {
      const o = canvas.current;
      if (!alive || !o) return;
      o.width = c.width;
      o.height = c.height;
      o.getContext("2d")!.drawImage(c, 0, 0);
    });
    return () => {
      alive = false;
    };
  }, [id, color, aspect]);
  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />;
}

/** 프레임마다 작은 그림. 하나씩 만들어지는 대로 채움 */
export function useFrontThumbs(color: FrontColor, aspect: number) {
  const [made, setMade] = useState<Partial<Record<FrontId, string>>>({});
  useEffect(() => {
    let alive = true;
    (async () => {
      for (const id of FRONT_IDS) {
        const url = await frontThumb(id, color, aspect);
        if (!alive) return;
        setMade((m) => ({ ...m, [id]: url }));
      }
    })().catch(() => {});
    return () => {
      alive = false;
    };
  }, [color, aspect]);
  return made;
}

export function FrontThumb({ src, aspect, on, height }: { src?: string; aspect: number; on: boolean; height: number }) {
  return (
    <span
      className={cx("front-thumb mx-auto block", on && "is-on")}
      style={{ height, width: height * (aspect > 1 ? 4 / 3 : 3 / 4), backgroundSize: src ? "100% 100%, auto 86%" : "auto 86%", ...(src && { backgroundImage: `url(${src}), var(--who)` }) }}
    />
  );
}
