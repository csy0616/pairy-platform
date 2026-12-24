"use client";

import { canvasBlob, drawCover, loadImage, makeCanvas } from "@/lib/image";
import { drawDeco, type Deco } from "./deco";
import { drawFront, type FrontColor, type FrontId } from "./front";
import { fitInside, stripLayout, type LayoutId } from "./layout";
import { PATTERN_GROUPS, drawPattern, pattern, type PatternId } from "./patterns";

const FONT = `"Pretendard Variable", Pretendard, sans-serif`;

export type Stamps = { date: string | null; steps: string | null; meet: string | null };
export type CutFront = { front: FrontId; frontColor: FrontColor };
export type CutFronts = (CutFront | null)[];
/** i 번째 컷에 씌울 프레임 */
export const frontOf = (l: CutFront & { fronts?: CutFronts }, i: number): CutFront => l.fronts?.[i] ?? { front: l.front, frontColor: l.frontColor };
export type StripInput = { cuts: Blob[]; layout: LayoutId; frame: PatternId; front?: FrontId; frontColor?: FrontColor; /** 컷마다 따로 고른 프레임. 없는 컷은 front 를 씀 */ fronts?: CutFronts; /** 찍은 사람 이름. 고른 사람만 넣음 */ title?: string | null; stamps: Stamps; deco?: Deco };

function rounded(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

/** 프레임 + 컷 + 아래 글자 (꾸미기 화면의 바탕. deco 를 주면 스티커 · 펜까지) */
export async function composeStrip({ cuts, layout, frame, front = "none", frontColor = "white", fronts, title, stamps, deco }: StripInput) {
  const l = stripLayout(layout);
  const [c, g] = makeCanvas(l.width, l.height);
  await drawPattern(g, frame, l.width, l.height);
  for (let i = 0; i < l.cells.length; i++) {
    const cell = l.cells[i];
    g.save();
    rounded(g, cell.x, cell.y, cell.w, cell.h, 6);
    g.clip();
    g.fillStyle = "#D9D4DA";
    g.fillRect(cell.x, cell.y, cell.w, cell.h);
    if (cuts[i]) {
      const url = URL.createObjectURL(cuts[i]);
      drawCover(g, await loadImage(url), cell.x, cell.y, cell.w, cell.h);
      URL.revokeObjectURL(url);
    }
    const own = frontOf({ front, frontColor, fronts }, i);
    await drawFront(g, own.front, own.frontColor, cell);
    g.restore();
  }
  const ink = pattern(frame).ink;
  const sub = [stamps.date, stamps.steps, stamps.meet].filter(Boolean).join("  |  ");
  await document.fonts.ready;
  // 아래 글자: 아무것도 안 골랐으면 비워 둠. 무늬 위에서도 글자가 읽히게 같은 무늬 위에 반투명 판을 깖
  g.font = `700 46px ${FONT}`;
  const small = title ? 26 : 32;
  const tw = Math.max(title ? g.measureText(title).width : 0, sub.length * small * 0.58) + 72;
  const plate = title && sub ? 118 : title ? 84 : 72;
  if ((title || sub) && !PATTERN_GROUPS[0].items.includes(frame)) {
    g.fillStyle = ink === "#FFFFFF" ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.78)";
    rounded(g, l.width / 2 - tw / 2, l.footer.y + 85 - plate / 2, tw, plate, 40);
    g.fill();
  }
  g.fillStyle = ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (title) g.fillText(title, l.width / 2, l.footer.y + (sub ? 68 : 86), l.width - 120);
  if (sub) {
    g.font = `600 ${small}px ${FONT}`;
    g.fillText(sub, l.width / 2, l.footer.y + (title ? 114 : 86), l.width - 120);
  }
  if (deco) await drawDeco(g, deco, l.width, l.height, l.cells);
  return c;
}

/** 인스타 스토리 크기(1080×1920): 사진 무늬 위에 가운데로 */
export async function storyImage(src: string, frame: PatternId = "aurora") {
  const [c, g] = makeCanvas(1080, 1920);
  await drawPattern(g, frame, 1080, 1920);
  const img = await loadImage(src);
  const r = fitInside(img.naturalWidth, img.naturalHeight, { x: 90, y: 200, w: 900, h: 1500 });
  g.shadowColor = "rgba(0,0,0,0.28)";
  g.shadowBlur = 50;
  g.shadowOffsetY = 22;
  g.drawImage(img, r.x, r.y, r.w, r.h);
  return canvasBlob(c, "image/jpeg", 0.92);
}
