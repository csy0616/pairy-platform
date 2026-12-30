"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { applyBeauty, isBeautyOff, type Beauty } from "@/lib/booth/beauty";
import { applyTone, type ToneId } from "@/lib/booth/tone";
import { Button, Spinner, cx } from "@/components/ui";
import type { Camera } from "./useCamera";

/**
 * 카메라 미리보기. 보정이 켜져 있으면 보정한 화면을 위에 덮어 그림 (작게 줄여서 계산 -> 폰에서도 끊기지 않게)
 * children: 카운트다운 · 얼굴 가이드처럼 위에 겹칠 것
 */
export function CameraView({
  camera,
  aspect,
  beauty,
  filter = "none",
  children,
  className,
  onFaces,
}: {
  camera: Camera;
  aspect: number;
  beauty: Beauty;
  /** 사진 필터 미리보기 */
  filter?: ToneId;
  children?: ReactNode;
  className?: string;
  /** 찾은 얼굴 수 (-1 = 보정 모델을 못 불러옴) */
  onFaces?: (n: number) => void;
}) {
  const overlay = useRef<HTMLCanvasElement>(null);
  const { video, ready, error, mirrored, grab, retry } = camera;
  const off = isBeautyOff(beauty) && filter === "none";
  const level = useRef(beauty);
  const tint = useRef(filter);
  const report = useRef(onFaces);
  useEffect(() => {
    level.current = beauty;
    tint.current = filter;
    report.current = onFaces;
  });

  useEffect(() => {
    if (!ready || off) return;
    let alive = true;
    let last = -2;
    const loop = async () => {
      while (alive) {
        const c = document.visibilityState === "visible" ? grab(aspect, 420) : null;
        if (c) {
          const n = await applyBeauty(c, level.current).catch(() => -1);
          applyTone(c, tint.current);
          const o = overlay.current;
          if (!alive || !o) return;
          o.width = c.width;
          o.height = c.height;
          o.getContext("2d")?.drawImage(c, 0, 0);
          if (n !== last) report.current?.((last = n));
        }
        await new Promise((r) => setTimeout(r, c ? 40 : 300));
      }
    };
    loop();
    return () => {
      alive = false;
    };
  }, [ready, off, aspect, grab]);

  return (
    <div className={cx("relative overflow-hidden rounded-[4px] bg-[#1f1a22]", className)} style={{ aspectRatio: aspect }}>
      <video ref={video} playsInline muted className={cx("absolute inset-0 size-full object-cover", mirrored && "-scale-x-100")} />
      {!off && ready && <canvas ref={overlay} aria-hidden className="absolute inset-0 size-full" />}
      {!ready && !error && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Spinner light />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center text-[14px] text-[#fff]">
          <p>{error}</p>
          <Button size="sm" variant="glass" onClick={retry}>
            다시 시도
          </Button>
        </div>
      )}
      {children}
    </div>
  );
}
