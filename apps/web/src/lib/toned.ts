"use client";

// 붙인 사진에 필터 입히기 (다이어리 · 스티커북). 원본은 그대로 두고 고른 필터 이름만 저장함

import { useEffect, useState } from "react";
import { loadImage, makeCanvas } from "@/lib/image";
import { TONES, applyTone, type ToneId } from "./booth/tone";

export const isTone = (v: unknown): v is ToneId => typeof v === "string" && v in TONES;
const made = new Map<string, Promise<string>>();
/** 필터를 입힌 사진 주소. max = 긴 변 */
export function tonedUrl(url: string, tone: ToneId, max = 1400): Promise<string> {
  if (tone === "none" && max >= 1400) return Promise.resolve(url);
  const key = `${tone} ${max} ${url}`;
  if (!made.has(key))
    made.set(
      key,
      (async () => {
        const img = await loadImage(url);
        const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const [c, g] = makeCanvas(img.naturalWidth * k, img.naturalHeight * k);
        g.drawImage(img, 0, 0, c.width, c.height);
        applyTone(c, tone);
        const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.92));
        if (!blob) throw new Error("tone");
        return URL.createObjectURL(blob);
      })().catch((e) => (made.delete(key), Promise.reject(e))),
    );
  return made.get(key)!;
}
/** 화면용. 다 만들 때까지는 원본을 보여 줌 */
export function useToned(url: string | null | undefined, tone: ToneId | undefined) {
  const [done, setDone] = useState<{ key: string; src: string } | null>(null);
  const key = `${tone} ${url}`;
  useEffect(() => {
    if (!url || !tone || tone === "none") return;
    let alive = true;
    tonedUrl(url, tone).then((src) => alive && setDone({ key, src })).catch(() => {});
    return () => {
      alive = false;
    };
  }, [url, tone, key]);
  return done?.key === key ? done.src : url;
}
