"use client";

import { useEffect, useRef } from "react";
import { loadDecoFonts } from "@/lib/booth/deco";
import { loadImage, makeCanvas } from "@/lib/image";
import { FRAMES, TAPES, TAPE_H, frameBox, type DiaryItem, type FrameId, type TapeId } from "@/lib/diary";
import { drawFrame, drawTape } from "@/lib/diary-draw";
import { DecoBody, decoLabel } from "@/components/booth/DecoBoard";

const W = 560; // 화면에 그리는 해상도

export function FrameView({ frame, aspect, url, caption = "", width }: { frame: FrameId; aspect: number; url?: string; caption?: string; width: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { h } = frameBox(frame, aspect);
  useEffect(() => {
    let alive = true;
    const paint = async () => {
      const [img] = await Promise.all([url ? loadImage(url).catch(() => null) : null, caption ? loadDecoFonts() : null]);
      // 다 그린 다음 한 번에 바꿔서 깜빡이지 않게
      const [layer, g] = makeCanvas(W, W * h);
      await drawFrame(g, frame, aspect, img, caption, W);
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
  }, [frame, aspect, url, caption, h]);
  return <canvas ref={ref} className="block drop-shadow-[0_4px_7px_rgb(50_24_38/0.32)]" style={{ width, aspectRatio: 1 / h }} />;
}

export function TapeView({ tape, width }: { tape: TapeId; width: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    c.width = 400;
    c.height = 400 * TAPE_H;
    drawTape(g, tape, 400);
  }, [tape]);
  return <canvas ref={ref} className="block drop-shadow-[0_1px_2px_rgb(50_24_38/0.3)]" style={{ width, aspectRatio: 1 / TAPE_H }} />;
}

export function DiaryBody({ item, url }: { item: DiaryItem; url?: string }) {
  const width = `${item.size * 100}cqw`;
  if (item.kind === "photo") return <FrameView frame={item.frame} aspect={item.aspect} url={url} caption={item.caption} width={width} />;
  if (item.kind === "tape") return <TapeView tape={item.tape} width={width} />;
  return <DecoBody item={item} />;
}

export const diaryLabel = (i: DiaryItem) => (i.kind === "photo" ? `${FRAMES[i.frame].label} 사진${i.caption && ` "${i.caption}"`}` : i.kind === "tape" ? `${TAPES[i.tape].label} 테이프` : decoLabel(i));
