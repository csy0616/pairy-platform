"use client";

// 다이어리에 붙는 것 그리기. 화면도 저장 이미지도 이 함수들로 그려서 똑같이 나옴

import { drawCover, loadImage, makeCanvas } from "@/lib/image";
import { drawDeco, loadDecoFonts, type DecoItem } from "./booth/deco";
import { DIARY_ASPECT, PAPERS, TAPE_H, frameOf, paperFocus, paperPhoto, slotColor, type DiaryDraft, type Paper, type PaperId, type PhotoItem, type TapeId } from "./diary";

type G = CanvasRenderingContext2D;
const HAND = `"Nanum Pen Script", "Gaegu", "Yomogi", "Pretendard Variable", cursive`;

// 같은 그림을 여러 번 내려받지 않게
const cache = new Map<string, Promise<HTMLImageElement | null>>();
const image = (src: string) => {
  if (!cache.has(src)) cache.set(src, loadImage(src).catch(() => (cache.delete(src), null)));
  return cache.get(src)!;
};
export const tapeUrl = (t: TapeId) => `/tapes/${t}.webp`;

/** 가로 w 로 틀과 사진. 빈칸은 단색, hint 면 + 표시 */
export async function drawPhotoItem(g: G, item: PhotoItem, urls: Record<string, string>, w: number, slot: string, hint: boolean) {
  const f = frameOf(item.frame, item.aspect);
  const h = w / f.aspect;
  if (item.frame === "print") {
    g.fillStyle = "#FDFCFA";
    g.fillRect(0, 0, w, h);
  }
  const pics = await Promise.all(f.wins.map((_, i) => (item.photos[i] && urls[item.photos[i]] ? image(urls[item.photos[i]]) : null)));
  f.wins.forEach(([x, y, ww, hh], i) => {
    // 틀 그림과 사이가 뜨지 않게 1px 넉넉히
    const r = { x: x * w - 1, y: y * h - 1, w: ww * w + 2, h: hh * h + 2 };
    g.save();
    g.beginPath();
    g.rect(r.x, r.y, r.w, r.h);
    g.clip();
    g.fillStyle = slot;
    g.fillRect(r.x, r.y, r.w, r.h);
    const pic = pics[i];
    if (pic) drawCover(g, pic, r.x, r.y, r.w, r.h, 0.22); // 얼굴이 잘리지 않게 위쪽을 남김
    else if (hint) {
      const m = Math.min(r.w, r.h);
      const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2];
      g.strokeStyle = "#A79C98";
      g.lineWidth = Math.max(1.5, m * 0.014);
      g.lineCap = "round";
      g.beginPath();
      g.arc(cx, cy, m * 0.13, 0, 7);
      g.moveTo(cx - m * 0.055, cy);
      g.lineTo(cx + m * 0.055, cy);
      g.moveTo(cx, cy - m * 0.055);
      g.lineTo(cx, cy + m * 0.055);
      g.stroke();
    }
    g.restore();
  });
  if (item.frame !== "print") {
    const art = await image(`/frames/${item.frame}.webp`);
    if (art) g.drawImage(art, 0, 0, w, h);
  }
  if (item.caption && f.caption) {
    const card = item.frame === "pass_w";
    let px = card ? h * 0.12 : Math.min(w * 0.1, h * 0.13);
    const max = w * (card ? 0.3 : 0.86);
    await document.fonts.load(`${px}px "Nanum Pen Script"`, item.caption).catch(() => {});
    do g.font = `400 ${px}px ${HAND}`;
    while (g.measureText(item.caption).width > max && (px *= 0.93) > 6);
    g.fillStyle = item.frame.startsWith("black") ? "#FFFFFF" : "#2F282D";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(item.caption, f.caption[0] * w, f.caption[1] * h);
  }
}

function drawPaper(g: G, paper: PaperId, w: number, h: number) {
  const u = w / 1000;
  const fill = (c: string, x = 0, fw = w) => {
    g.fillStyle = c;
    g.fillRect(x, 0, fw, h);
  };
  const dots = (gap: number, r: number, color: string, x0 = 0, x1 = w) => {
    g.save();
    g.beginPath();
    g.rect(x0, 0, x1 - x0, h);
    g.clip();
    g.fillStyle = color;
    g.beginPath();
    for (let y = (gap / 4) * u, row = 0; y < h + r * u; y += (gap / 2) * u, row++)
      for (let x = x0 + (row % 2 ? gap / 2 : 0) * u; x < x1 + r * u; x += gap * u) {
        g.moveTo(x + r * u, y);
        g.arc(x, y, r * u, 0, 7);
      }
    g.fill();
    g.restore();
  };
  switch (paper) {
    case "white":
      return fill("#FFFFFF");
    case "grid":
      fill("#FFFFFF");
      g.strokeStyle = "#E4E2E4";
      g.lineWidth = 1.8 * u;
      g.beginPath();
      for (let x = 45 * u; x < w; x += 45 * u) {
        g.moveTo(x, 0);
        g.lineTo(x, h);
      }
      for (let y = 45 * u; y < h; y += 45 * u) {
        g.moveTo(0, y);
        g.lineTo(w, y);
      }
      return g.stroke();
    case "dot":
      fill("#FFFFFF");
      return dots(86, 8, "#D9D8DA");
    case "mintdot":
      fill("#DDF6EF");
      return dots(76, 5, "#6F7C78");
    case "pink":
      fill("#FFF9FA");
      g.fillStyle = "rgba(244,178,194,0.42)";
      for (let x = 0; x < w; x += 72 * u) g.fillRect(x, 0, 36 * u, h);
      for (let y = 0; y < h; y += 72 * u) g.fillRect(0, y, w, 36 * u);
      return;
    case "choco":
      fill("#FFF6EC");
      for (let x = 0; x < w; x += 125 * u) {
        fill("#F8CED8", x, 62 * u);
        fill("#6B473C", x + 88 * u, 11 * u);
      }
  }
}

const papers = new Map<PaperId, string>();
/** 배경 주소. 지워진 사진이면 흰 종이 */
export function paperUrl(p: Paper, urls: Record<string, string> = {}): string {
  const photo = paperPhoto(p);
  if (photo) return urls[photo] ?? paperUrl("white");
  const paper = p as PaperId;
  if ("image" in PAPERS[paper]) return `/backgrounds/${paper}.webp`;
  if (!papers.has(paper)) {
    const [c, g] = makeCanvas(1200, 1200 / DIARY_ASPECT);
    drawPaper(g, paper, c.width, c.height);
    papers.set(paper, c.toDataURL("image/png"));
  }
  return papers.get(paper)!;
}

/** 한 장을 이미지로. hint 면 빈칸에 + (레이아웃 미리보기) */
export async function diaryImage(draft: DiaryDraft, urls: Record<string, string>, width = 1200, hint = false) {
  const [c, g] = makeCanvas(width, width / DIARY_ASPECT);
  await Promise.all([loadDecoFonts(), document.fonts.ready]);
  const k = c.width / 720;
  const paper = await image(paperUrl(draft.paper, urls));
  if (paper) drawCover(g, paper, 0, 0, c.width, c.height, paperFocus(draft.paper));
  else drawPaper(g, "white", c.width, c.height);
  await drawDeco(g, { items: [], strokes: draft.strokes }, c.width, c.height);
  for (const it of draft.items) {
    if (it.kind !== "photo" && it.kind !== "tape") {
      await drawDeco(g, { items: [it as DecoItem], strokes: [] }, c.width, c.height);
      continue;
    }
    const w = it.size * c.width;
    const h = it.kind === "photo" ? w / frameOf(it.frame, it.aspect).aspect : TAPE_H * w;
    const [layer, l] = makeCanvas(Math.ceil(w), Math.ceil(h));
    if (it.kind === "photo") await drawPhotoItem(l, it, urls, w, slotColor(draft.paper), hint);
    else {
      const art = await image(tapeUrl(it.tape));
      if (art) l.drawImage(art, 0, 0, w, h);
    }
    g.save();
    g.translate(it.x * c.width, it.y * c.height);
    g.rotate((it.rotation * Math.PI) / 180);
    // 바닥에 닿은 짧은 그림자 + 넓게 퍼진 그림자
    for (const [blur, y, a] of it.kind === "photo" ? [[3, 1, 0.3], [15, 7, 0.24]] : [[3, 1, 0.22]]) {
      g.shadowColor = `rgba(48,30,38,${a})`;
      g.shadowBlur = blur * k;
      g.shadowOffsetY = y * k;
      g.drawImage(layer, -w / 2, -h / 2);
    }
    g.restore();
  }
  return c;
}
