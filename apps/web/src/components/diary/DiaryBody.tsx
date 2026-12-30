"use client";

import { useEffect, useRef } from "react";
import { loadDecoFonts } from "@/lib/booth/deco";
import { makeCanvas } from "@/lib/image";
import { TAPES, TAPE_H, frameLabel, frameOf, type DiaryItem, type PhotoItem, type TapeId } from "@/lib/diary";
import { drawPhotoItem, tapeUrl } from "@/lib/diary-draw";
import { DecoBody, decoLabel } from "@/components/booth/DecoBoard";

const W = 640; // 화면에 그리는 해상도
const SHADOW = "drop-shadow(0 1px 1px rgb(48 30 38 / 0.3)) drop-shadow(0 5px 7px rgb(48 30 38 / 0.24))";

export function PhotoFrame({ item, urls, slot, width }: { item: PhotoItem; urls: Record<string, string>; slot: string; width: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { aspect } = frameOf(item.frame, item.aspect);
  // 다시 그릴 이유가 되는 것만 묶어서, 끌어 옮기는 동안에는 다시 그리지 않음
  const need = JSON.stringify([item.frame, item.aspect, item.caption, item.photos.map((p) => p && urls[p]), slot]);
  const latest = useRef({ item, urls, slot });
  useEffect(() => {
    latest.current = { item, urls, slot };
  });
  useEffect(() => {
    let alive = true;
    const paint = async () => {
      const now = latest.current;
      if (now.item.caption) await loadDecoFonts();
      const [layer, g] = makeCanvas(W, W / aspect);
      await drawPhotoItem(g, now.item, now.urls, W, now.slot, true);
      const c = ref.current;
      if (!alive || !c) return;
      c.width = layer.width;
      c.height = layer.height;
      c.getContext("2d")?.drawImage(layer, 0, 0);
    };
    paint().catch(() => {});
    return () => {
      alive = false;
    };
  }, [need, aspect]);
  return <canvas ref={ref} className="block" style={{ width, aspectRatio: aspect, filter: SHADOW }} />;
}

export const TapeView = ({ tape, width }: { tape: TapeId; width: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={tapeUrl(tape)} alt="" draggable={false} className="block max-w-none drop-shadow-[0_1px_1.5px_rgb(48_30_38/0.28)]" style={{ width, aspectRatio: 1 / TAPE_H }} />
);

export function DiaryBody({ item, urls, slot }: { item: DiaryItem; urls: Record<string, string>; slot: string }) {
  const width = `${item.size * 100}cqw`;
  if (item.kind === "photo") return <PhotoFrame item={item} urls={urls} slot={slot} width={width} />;
  if (item.kind === "tape") return <TapeView tape={item.tape} width={width} />;
  return <DecoBody item={item} />;
}

export function diaryLabel(i: DiaryItem) {
  if (i.kind === "tape") return `${TAPES[i.tape]} 테이프`;
  if (i.kind !== "photo") return decoLabel(i);
  const empty = i.photos.filter((p) => !p).length;
  return `${frameLabel(i.frame)}${empty ? `, 빈칸 ${empty}개` : ""}${i.caption && ` "${i.caption}"`}`;
}
