"use client";

// 다이어리에 붙는 것 그리기 (저장 이미지 · 미리보기). 화면은 components/diary/DiaryBody 가 같은 계산으로 그림

import { loadImage, makeCanvas } from "@/lib/image";
import { drawDeco, loadDecoFonts, type DecoItem } from "./booth/deco";
import { weekdayLabel } from "./date";
import {
  BOARD_ASPECT, HEAD, NOTE, PAGE_ASPECT, PAPERS, RECEIPT_ASPECT, TAPE_H, TICKETS, TICKET_ASPECT, frameOf, isPlain, paperFocus, paperPhoto, receiptRows, slotColor,
  type DiaryDraft, type DiaryItem, type Paper, type PaperId, type PhotoItem, type ReceiptItem, type Shot, type TapeId, type TicketItem,
} from "./diary";
import { barcodeBars } from "./receipt";

type G = CanvasRenderingContext2D;
export const HAND = `"Nanum Pen Script", "Gaegu", "Yomogi", "Pretendard Variable", cursive`;
const SANS = `"Pretendard Variable", Pretendard, sans-serif`;

// 같은 그림을 여러 번 내려받지 않게
const cache = new Map<string, Promise<HTMLImageElement | null>>();
const image = (src: string) => {
  if (!cache.has(src)) cache.set(src, loadImage(src).catch(() => (cache.delete(src), null)));
  return cache.get(src)!;
};
export const tapeUrl = (t: TapeId) => `/tapes/${t}.webp`;

/** 글자 폭 어림 (글자 크기 = 1). 영문 0.5, 한글 0.9 */
const textWidth = (t: string) => Array.from(t).reduce((w, ch) => w + (/[ -~]/.test(ch) ? 0.46 : 0.86), 0);
/** 폴라로이드 아래 글씨 크기 (틀 가로 기준) */
export const captionSize = (text: string) => Math.min(0.1, 0.86 / Math.max(1, textWidth(text)));
/** 한 줄 일기 글씨 크기 · 줄 높이 (종이 가로 기준). 두 줄까지 */
export const NOTE_PX = 0.076;
export const NOTE_LINE = 0.072;

/** 칸을 사진으로 채우기. x · y 자리를 남기고 z 배 확대 (화면의 object-position + scale 과 같은 계산) */
function drawShot(g: G, img: HTMLImageElement, s: Shot, x: number, y: number, w: number, h: number) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight) * s.z;
  const [iw, ih] = [img.naturalWidth * k, img.naturalHeight * k];
  g.drawImage(img, x - (iw - w) * s.x, y - (ih - h) * s.y, iw, ih);
}

async function drawPhotoItem(g: G, item: PhotoItem, urls: Record<string, string>, w: number, slot: string) {
  const f = frameOf(item.frame, item.aspect);
  const h = w / f.aspect;
  if (item.frame === "print") {
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 0, w, h);
  }
  const pics = await Promise.all(item.photos.map((p) => (p && urls[p.id] ? image(urls[p.id]) : null)));
  f.wins.forEach(([x, y, ww, hh], i) => {
    const e = item.frame.includes("_") ? 1 : 0; // 틀 그림과 사이가 뜨지 않게 1px 넉넉히
    const r = { x: x * w - e, y: y * h - e, w: ww * w + e * 2, h: hh * h + e * 2 };
    g.save();
    g.beginPath();
    if (f.shape) f.shape.forEach(([a, b], k) => (k ? g.lineTo(r.x + a * r.w, r.y + b * r.h) : g.moveTo(r.x + a * r.w, r.y + b * r.h)));
    else if (item.frame === "photo") g.roundRect(r.x, r.y, r.w, r.h, w * 0.035);
    else g.rect(r.x, r.y, r.w, r.h);
    g.clip();
    g.fillStyle = slot;
    g.fillRect(r.x, r.y, r.w, r.h);
    const pic = pics[i];
    if (pic) drawShot(g, pic, item.photos[i]!, r.x, r.y, r.w, r.h);
    g.restore();
  });
  if (item.frame.includes("_")) {
    const art = await image(`/frames/${item.frame}.webp`);
    if (art) g.drawImage(art, 0, 0, w, h);
  }
  if (item.caption && f.caption) {
    g.font = `400 ${captionSize(item.caption) * w}px ${HAND}`;
    g.fillStyle = item.frame.startsWith("black") ? "#FFFFFF" : "#2F282D";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(item.caption, f.caption[0] * w, f.caption[1] * h);
  }
}

/** 하루 영수증 한 장. 가로 w */
export function drawReceipt(g: G, { receipt: r }: ReceiptItem, w: number) {
  const h = w / RECEIPT_ASPECT;
  const u = w / 100;
  g.fillStyle = "#FFFEFB";
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w, 0);
  g.lineTo(w, h - 4 * u);
  for (let i = 0; i <= 20; i++) g.lineTo(w - (i * w) / 20, h - (i % 2 ? 0 : 4 * u)); // 톱니로 뜯은 끝
  g.closePath();
  g.fill();
  const ink = "#2B2730";
  const text = (t: string, x: number, y: number, px: number, weight = 500, align: CanvasTextAlign = "left", color = ink) => {
    g.font = `${weight} ${px * u}px ${SANS}`;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillStyle = color;
    g.fillText(t, x * u, y * u);
  };
  const dash = (y: number) => {
    g.fillStyle = "#C9C4CC";
    for (let x = 9; x < 91; x += 3.2) g.fillRect(x * u, y * u, 1.8 * u, 0.5 * u);
  };
  text("PAIRY MART", 50, 14, 8.6, 800, "center");
  text(`${r.day.replaceAll("-", ".")} (${weekdayLabel(r.day)})`, 50, 24, 5.4, 500, "center", "#7C7580");
  dash(32);
  receiptRows(r).forEach(([k, v], i) => {
    text(k, 9, 42 + i * 11, 6.4);
    text(v, 91, 42 + i * 11, 6.4, 700, "right");
  });
  dash(97);
  text("TOTAL", 9, 108, 7, 800);
  text(`${r.points.toLocaleString("ko-KR")}P`, 91, 108, 10.5, 800, "right");
  dash(118);
  const bars = barcodeBars(r.day.replaceAll("-", "") + r.steps);
  const unit = 74 / bars.reduce((s, [b, gap]) => s + b + gap, 0);
  let x = 13;
  g.fillStyle = ink;
  for (const [b, gap] of bars) {
    g.fillRect(x * u, 126 * u, b * unit * u, 20 * u);
    x += (b + gap) * unit;
  }
  text("오늘 하루도 고마워요", 50, 153, 5, 500, "center", "#7C7580");
}

/** 티켓 한 장. 가로 w */
export function drawTicket(g: G, { style, title, place, seat, day }: TicketItem, w: number) {
  const t = TICKETS[style];
  const u = w / 100;
  const h = w / TICKET_ASPECT;
  const cut = 74 * u; // 절취선
  g.fillStyle = t.paper;
  g.beginPath();
  g.roundRect(0, 0, w, h, 2.4 * u);
  g.fill();
  g.fillStyle = t.color;
  g.beginPath();
  g.roundRect(0, 0, 9 * u, h, [2.4 * u, 0, 0, 2.4 * u]);
  g.fill();
  const text = (s: string, x: number, y: number, px: number, weight: number, color: string, max = 58) => {
    let size = px;
    do g.font = `${weight} ${size * u}px ${SANS}`;
    while (g.measureText(s).width > max * u && (size *= 0.94) > 2);
    g.fillStyle = color;
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(s, x * u, y * u);
  };
  g.save();
  g.translate(4.7 * u, h / 2);
  g.rotate(-Math.PI / 2);
  g.font = `800 ${4 * u}px ${SANS}`;
  g.fillStyle = t.paper;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t.head, 0, 0, h * 0.86);
  g.restore();
  const sub = "#8A8088";
  const ink = "#262128";
  text(title || "제목", 14, 9.6, 7.4, 800, title ? ink : "#C4BCC2", 57);
  text(place || "장소", 14, 17.6, 4, 500, place ? "#5D555C" : "#C4BCC2", 57);
  ([["DATE", day.slice(2).replaceAll("-", ".")], ["DAY", `${weekdayLabel(day)}요일`], ["SEAT", seat || "자유석"]] as const).forEach(([k, v], i) => {
    text(k, 14 + i * 20, 26.6, 2.6, 700, sub, 17);
    text(v, 14 + i * 20, 32, 4.4, 700, ink, 18);
  });
  // 오른쪽 조각: 바코드
  g.fillStyle = ink;
  const bars = barcodeBars(title + day + seat).slice(0, 26);
  const unit = (h - 9 * u) / bars.reduce((s, [b, gap]) => s + b + gap, 0);
  let y = 4.5 * u;
  for (const [b, gap] of bars) {
    g.fillRect(82 * u, y, 11 * u, b * unit);
    y += (b + gap) * unit;
  }
  g.fillStyle = "rgba(40,30,38,0.28)";
  for (let k = 3.6; k < 38; k += 2.4) g.fillRect(cut - 0.2 * u, k * u, 0.4 * u, 1.2 * u);
  g.globalCompositeOperation = "destination-out";
  for (const cy of [0, h]) {
    g.beginPath();
    g.arc(cut, cy, 2.6 * u, 0, 7);
    g.fill();
  }
  g.globalCompositeOperation = "source-over";
}

/** 붙인 것의 가로 ÷ 세로 (글자 · 스티커는 스스로 정해짐) */
export function itemAspect(i: DiaryItem) {
  if (i.kind === "photo") return frameOf(i.frame, i.aspect).aspect;
  return i.kind === "tape" ? 1 / TAPE_H : i.kind === "receipt" ? RECEIPT_ASPECT : i.kind === "ticket" ? TICKET_ASPECT : null;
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
    case "pinkdot":
      fill("#FFC6DC");
      return dots(92, 12, "#3A2333");
    case "blackdot":
      fill("#17131A");
      return dots(86, 7, "#5B5160");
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
    const [c, g] = makeCanvas(1000, 1000 / PAGE_ASPECT);
    drawPaper(g, paper, c.width, c.height);
    papers.set(paper, c.toDataURL("image/png"));
  }
  return papers.get(paper)!;
}

/** 하루 한 장을 이미지로. day 가 없으면 배치 미리보기 (날짜 · 일기 없이 빈칸만) */
export async function diaryImage(draft: DiaryDraft, urls: Record<string, string>, width = 1200, day?: string) {
  const top = day ? HEAD * width : 0;
  const boardH = width / BOARD_ASPECT;
  const [c, g] = makeCanvas(width, day ? width / PAGE_ASPECT : boardH);
  await Promise.all([loadDecoFonts(), document.fonts.ready]);
  await document.fonts.load(`40px "Nanum Pen Script"`, draft.note + draft.items.map((i) => (i.kind === "photo" ? i.caption : "")).join("") || "가").catch(() => {});
  const k = c.width / 720;
  const paper = await image(paperUrl(draft.paper, urls));
  if (paper) {
    const s = Math.max(c.width / paper.naturalWidth, c.height / paper.naturalHeight);
    const [w, h] = [paper.naturalWidth * s, paper.naturalHeight * s];
    g.drawImage(paper, (c.width - w) / 2, (c.height - h) * paperFocus(draft.paper), w, h);
  } else drawPaper(g, "white", c.width, c.height);
  if (day) {
    if (!isPlain(draft.paper)) {
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, top);
      g.fillRect(0, top + boardH, c.width, c.height);
    }
    const u = c.width;
    g.textBaseline = "middle";
    g.textAlign = "left";
    g.fillStyle = "#1F1A22";
    g.font = `800 ${0.082 * u}px ${SANS}`;
    const d = String(Number(day.slice(8)));
    g.fillText(d, 0.05 * u, top * 0.55);
    const x = 0.05 * u + g.measureText(d).width + 0.028 * u;
    g.font = `700 ${0.032 * u}px ${SANS}`;
    g.fillText(`${weekdayLabel(day)}요일`, x, top * 0.4);
    g.font = `500 ${0.028 * u}px ${SANS}`;
    g.fillStyle = "#8A8088";
    g.fillText(day.slice(0, 7).replace("-", "."), x, top * 0.7);
    if (draft.note) {
      g.fillStyle = "#1F1A22";
      g.textAlign = "center";
      g.font = `400 ${NOTE_PX * u}px ${HAND}`;
      const lines = [""];
      const wide = (t: string) => g.measureText(t).width > u * 0.88;
      // 낱말에서 줄을 바꾸고, 한 낱말이 한 줄보다 길면 글자에서
      for (const part of draft.note.split(/(?<= )/).flatMap((w) => (wide(w) ? [...w] : [w]))) {
        if (wide((lines.at(-1)! + part).trimEnd()) && lines.length < 2) lines.push("");
        lines[lines.length - 1] += part;
      }
      lines.forEach((t, i) => g.fillText(t.trim(), u / 2, top + boardH + (NOTE / 2 + (i - (lines.length - 1) / 2) * NOTE_LINE) * u, u * 0.92));
    }
  }
  g.save();
  g.translate(0, top);
  g.beginPath();
  g.rect(0, 0, c.width, boardH);
  g.clip();
  await drawDeco(g, { items: [], strokes: draft.strokes }, c.width, boardH);
  for (const it of draft.items) {
    if (it.kind === "sticker" || it.kind === "text" || it.kind === "doodle") {
      await drawDeco(g, { items: [it as DecoItem], strokes: [] }, c.width, boardH);
      continue;
    }
    const w = it.size * c.width;
    const h = w / itemAspect(it)!;
    const [layer, l] = makeCanvas(Math.ceil(w), Math.ceil(h));
    if (it.kind === "photo") await drawPhotoItem(l, it, urls, w, slotColor(draft.paper));
    else if (it.kind === "receipt") drawReceipt(l, it, w);
    else if (it.kind === "ticket") drawTicket(l, it, w);
    else {
      const art = await image(tapeUrl(it.tape));
      if (art) l.drawImage(art, 0, 0, w, h);
    }
    g.save();
    g.translate(it.x * c.width, it.y * boardH);
    g.rotate((it.rotation * Math.PI) / 180);
    for (const [blur, y, a] of it.kind === "tape" ? [[3, 1, 0.22]] : [[2, 1, 0.16], [14, 5, 0.16]]) {
      g.shadowColor = `rgba(30,22,30,${a})`;
      g.shadowBlur = blur * k;
      g.shadowOffsetY = y * k;
      g.drawImage(layer, -w / 2, -h / 2);
    }
    g.restore();
  }
  g.restore();
  return c;
}
