"use client";

// 다이어리에 붙는 것 그리기 (저장 이미지 · 미리보기). 화면은 components/diary/DiaryBody 가 같은 계산으로 그림

import { loadImage, makeCanvas } from "@/lib/image";
import { trackName, type Track } from "./bgm";
import { SHELLS, bgmLook } from "./bgm-store";
import { fontInfo, readyFont } from "./booth/fonts";
import { drawDeco, loadDecoFonts, type DecoFont, type DecoItem } from "./booth/deco";
import { weekdayLabel } from "./date";
import {
  BOARD_ASPECT, HEAD, NOTE, PAGE_ASPECT, PAPERS, TAPE_H, TICKETS, TICKET_ASPECT, frameOf, isPlain, paperFocus, paperPhoto, slotColor,
  type DiaryDraft, type DiaryItem, type Paper, type PaperId, type PhotoItem, type Shot, type TapeId, type TicketItem,
} from "./diary";
import { MEMOS } from "./memo";
import { EDIT, SANS, TICKET_TEXT, line, loadFonts, memoCanvas, ticketPaper } from "./memo-draw";
import { diarySlip, readForm, readTint, slipAspect, slipCanvas } from "./receipt-draw";
import { tonedUrl } from "./toned";

type G = CanvasRenderingContext2D;
export const HAND = `"Nanum Pen Script", "Gaegu", "Yomogi", "Pretendard Variable", cursive`;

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
/** 일기 글씨 (종이 가로 기준). 짧으면 크게 가운데, 길거나 줄을 바꿨으면 작게 왼쪽부터 */
export function noteLook(note: string, font: DecoFont) {
  const long = note.includes("\n") || note.length > 40;
  const k = fontInfo(font).scale;
  return long ? ({ px: 0.054 * k, line: 0.076, align: "left" } as const) : ({ px: 0.076 * k, line: 0.086, align: "center" } as const);
}
function noteLines(g: G, note: string, max: number) {
  const out: string[] = [];
  const wide = (t: string) => g.measureText(t).width > max;
  // 낱말에서 줄을 바꾸고, 한 낱말이 한 줄보다 길면 글자에서
  for (const para of note.trimEnd().split("\n")) {
    out.push("");
    for (const part of para.split(/(?<= )/).flatMap((w) => (wide(w) ? [...w] : [w]))) {
      if (out.at(-1) && wide((out.at(-1)! + part).trimEnd())) out.push("");
      out[out.length - 1] += part;
    }
  }
  return out;
}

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
  const pics = await Promise.all(item.photos.map((p) => (p && urls[p.id] ? tonedUrl(urls[p.id], item.tone ?? "none").catch(() => urls[p.id]).then(image) : null)));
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

const HEAD_SCRIPT: Record<TicketItem["style"], string> = { movie: "Cinema", live: "Live", show: "Exhibition", trip: "Boarding", cafe: "Cafe" };
/** 티켓 제목과 자리에 쓰는 한글 명조 받아 두기 */
export const ticketFont = (items: { title: string; seat: string }[]) => document.fonts.load(`700 40px "Gowun Batang"`, `${items.map((t) => t.title + t.seat).join("")}제목자유석월화수목금토일`).catch(() => {});
/** 영화 · 공연 티켓 한 장. 가로 w. 글꼴은 loadFonts() 로 먼저 받아 둘 것 */
export function drawTicket(g: G, { style, title, place, seat, day }: TicketItem, w: number) {
  const t = TICKETS[style];
  const u = w / 100;
  const ink = "#262128";
  ticketPaper(g, w, w / TICKET_ASPECT, t.paper, t.color, day.replaceAll("-", "."), HEAD_SCRIPT[style]);
  g.save();
  g.translate(TICKET_TEXT * u, 0);
  g.fillStyle = title ? ink : "#B9B0B7";
  line(g, title || "제목", 5 * u, 16 * u, 71 * u, 11 * u, EDIT);
  g.fillStyle = place ? "#5D555C" : "#B9B0B7";
  line(g, place || "장소", 5.2 * u, 22.4 * u, 70 * u, 3.6 * u, SANS, 500);
  g.fillStyle = `${t.color}80`;
  g.fillRect(5 * u, 26.4 * u, 71 * u, 0.2 * u);
  ([["날짜", day.slice(5).replace("-", ".")], ["요일", weekdayLabel(day)], ["자리", seat || "자유석"]] as const).forEach(([k, v], i) => {
    const x = (5 + i * 24) * u;
    g.fillStyle = t.color;
    line(g, k, x, 30.6 * u, 20 * u, 2.6 * u, SANS, 500);
    g.fillStyle = ink;
    line(g, v, x, 37 * u, 22 * u, 6.4 * u, EDIT);
  });
  g.restore();
}

/** 붙인 것의 가로 ÷ 세로 (글자 · 스티커는 스스로 정해짐) */
export function itemAspect(i: DiaryItem) {
  if (i.kind === "photo") return frameOf(i.frame, i.aspect).aspect;
  return i.kind === "tape" ? 1 / TAPE_H : i.kind === "receipt" ? slipAspect(diarySlip(i.receipt), readForm(i.form)) : i.kind === "ticket" ? TICKET_ASPECT : i.kind === "memo" ? MEMOS[i.style].aspect : null;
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
    case "lined":
    case "ledger":
    case "ivory": {
      fill({ lined: "#FFFEFC", ledger: "#F7FBFD", ivory: "#FBF6EC" }[paper]);
      if (paper === "ivory") return;
      g.fillStyle = paper === "lined" ? "#DAD4D8" : "#B9D6E6";
      for (let y = 150 * u; y < h - 20 * u; y += 62 * u) g.fillRect(0, y, w, 2 * u);
      if (paper === "ledger") fill("#F0A3B6", 66 * u, 2.4 * u);
      return;
    }
    case "bullet":
      fill("#FFFDFD");
      g.fillStyle = "#DCCFD6";
      g.beginPath();
      for (let y = 40 * u; y < h; y += 40 * u)
        for (let x = 40 * u; x < w; x += 40 * u) {
          g.moveTo(x + 3 * u, y);
          g.arc(x, y, 3 * u, 0, 7);
        }
      return g.fill();
    case "planner": {
      fill("#FFFEFC");
      const [t, b] = [HEAD * w, w / BOARD_ASPECT];
      g.fillStyle = "#3A3338";
      for (let i = 0; i <= 4; i++) g.fillRect(30 * u, t + (b * i) / 4 + (i === 0 ? 8 : 0) * u, w - 60 * u, 2.4 * u);
      g.fillRect(w / 2, t + 8 * u, 2.4 * u, b - 8 * u);
      return;
    }
    case "bluestripe":
      fill("#FBFDFF");
      for (let x = 0; x < w; x += 78 * u) fill("#CFE1F1", x + 20 * u, 32 * u);
      return;
    case "starpink":
      fill("#FBDCE5");
      g.fillStyle = "#3A2B33";
      for (let y = HEAD * w + 40 * u, r = 0; y < HEAD * w + w / BOARD_ASPECT; y += 92 * u, r++)
        for (let x = (r % 2 ? 118 : 48) * u; x < w; x += 140 * u) {
          g.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const q = (i % 2 ? 7.5 : 18) * u;
            g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
          }
          g.fill();
        }
      return;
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
export async function diaryImage(draft: DiaryDraft, urls: Record<string, string>, width = 1200, day?: string, /** 종이 밖으로 나간 것까지 담을 여백. 0 이면 종이만 */ bleed = 0) {
  const top = day ? HEAD * width : 0;
  const boardH = width / BOARD_ASPECT;
  await Promise.all([loadDecoFonts(), loadFonts(), ticketFont(draft.items.filter((i) => i.kind === "ticket"))]);
  await document.fonts.load(`40px "Nanum Pen Script"`, draft.note + draft.items.map((i) => (i.kind === "photo" ? i.caption : "")).join("") || "가").catch(() => {});
  const look = noteLook(draft.note, draft.font);
  const noteFont = await readyFont(draft.font, look.px * width, draft.note || "가");
  const [, ruler] = makeCanvas(1, 1);
  ruler.font = noteFont;
  const lines = draft.note.trim() ? noteLines(ruler, draft.note, width * 0.88) : [];
  const noteH = Math.max(NOTE, lines.length * look.line + 0.06) * width;
  const [W, H] = [Math.round(width), Math.round(day ? top + boardH + noteH : boardH)];
  const [c, g] = makeCanvas(W + bleed * 2, H + bleed * 2);
  g.translate(bleed, bleed);
  const k = W / 720;
  const paper = await image(paperUrl(draft.paper, urls));
  g.save();
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  if (paper) {
    const s = Math.max(W / paper.naturalWidth, H / paper.naturalHeight);
    const [w, h] = [paper.naturalWidth * s, paper.naturalHeight * s];
    g.drawImage(paper, (W - w) / 2, (H - h) * paperFocus(draft.paper), w, h);
  } else drawPaper(g, "white", W, H);
  g.restore();
  if (day) {
    if (!isPlain(draft.paper)) {
      g.fillStyle = "#fff";
      g.fillRect(0, 0, W, top);
      g.fillRect(0, top + boardH, W, H - top - boardH);
    }
    const u = W;
    g.textBaseline = "middle";
    g.textAlign = "left";
    g.fillStyle = "#1F1A22";
    g.font = `800 ${0.082 * u}px ${SANS}`;
    const d = String(Number(day.slice(8)));
    g.fillText(d, 0.085 * u, top * 0.55);
    const x = 0.085 * u + g.measureText(d).width + 0.028 * u;
    g.font = `700 ${0.032 * u}px ${SANS}`;
    g.fillText(`${weekdayLabel(day)}요일`, x, top * 0.4);
    g.font = `500 ${0.028 * u}px ${SANS}`;
    g.fillStyle = "#8A8088";
    g.fillText(day.slice(0, 7).replace("-", "."), x, top * 0.7);
    if (draft.bgm.length) {
      await drawBgm(g, draft.bgm[0], u, top * 0.55);
    }
    if (lines.length) {
      g.fillStyle = "#1F1A22";
      g.textAlign = look.align;
      g.font = noteFont;
      lines.forEach((t, i) => g.fillText(t.trimEnd(), look.align === "left" ? 0.06 * u : u / 2, top + boardH + noteH / 2 + (i - (lines.length - 1) / 2) * look.line * u));
    }
  }
  g.save();
  g.translate(0, top);
  if (!bleed) {
    g.beginPath();
    g.rect(0, 0, W, boardH);
    g.clip();
  }
  await drawDeco(g, { items: [], strokes: draft.strokes }, W, boardH);
  for (const it of draft.items) {
    if (it.kind === "sticker" || it.kind === "text" || it.kind === "doodle") {
      await drawDeco(g, { items: [it as DecoItem], strokes: [] }, W, boardH);
      continue;
    }
    const w = it.size * W;
    const h = w / itemAspect(it)!;
    const [layer, l] = makeCanvas(Math.ceil(w), Math.ceil(h));
    if (it.kind === "photo") await drawPhotoItem(l, it, urls, w, slotColor(draft.paper));
    else if (it.kind === "receipt") l.drawImage(await slipCanvas(diarySlip(it.receipt), readForm(it.form), readTint(it.tint), w), 0, 0);
    else if (it.kind === "memo") l.drawImage(await memoCanvas(it, w), 0, 0);
    else if (it.kind === "ticket") drawTicket(l, it, w);
    else {
      const art = await image(tapeUrl(it.tape));
      if (art) l.drawImage(art, 0, 0, w, h);
    }
    g.save();
    g.translate(it.x * W, it.y * boardH);
    g.rotate((it.rotation * Math.PI) / 180);
    if (it.flip) g.scale(-1, 1);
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

/** 오른쪽 위 BGM 플레이어. 화면(components/diary/Bgm.tsx)과 같은 모양으로. cy = 세로 가운데 */
async function drawBgm(g: CanvasRenderingContext2D, t: Track, u: number, cy: number) {
  const { skin, shell } = bgmLook();
  const right = 0.95 * u;
  const pic = image;
  const cut = (text: string, max: number) => {
    let s = text;
    while (s.length > 1 && g.measureText(s).width > max) s = `${s.replace(/…$/, "").slice(0, -1)}…`;
    return s;
  };
  const name = trackName(t);
  g.textAlign = "left";
  g.textBaseline = "middle";
  if (skin === "mp3") {
    await document.fonts.load(`20px "Pairy Pixel"`).catch(() => {});
    const w = 0.57 * u;
    const [body, ...keys] = await Promise.all(["mp3", "mp3-heart", "mp3-next", "mp3-list"].map((n) => pic(`/bgm/${n}.webp`)));
    if (!body) return;
    const h = (w * body.height) / body.width;
    const [x, y] = [right - w, cy - h / 2];
    g.save();
    g.filter = SHELLS[shell][1];
    g.drawImage(body, x, y, w, h);
    g.restore();
    [[71.51, 32.16, 10.97, 39.65], [85.16, 19.38, 6.56, 26.87], [85.16, 53.3, 6.56, 27.31]].forEach(([a, b, c, d], i) => keys[i] && g.drawImage(keys[i], x + (w * a) / 100, y + (h * b) / 100, (w * c) / 100, (h * d) / 100));
    g.fillStyle = "#c6ccbd";
    g.beginPath();
    g.roundRect(x + w * 0.062, y + h * 0.194, w * 0.597, h * 0.611, w * 0.022);
    g.fill();
    g.fillStyle = "#23271f";
    g.font = `400 ${w * 0.066}px "Pairy Pixel", monospace`;
    g.fillText(cut(name, w * 0.53), x + w * 0.092, cy);
    return;
  }
  if (skin === "hand") {
    g.font = `400 ${0.054 * u}px "Nanum Pen Script", ${SANS}`;
    const s = cut(`♪ ${name}`, 0.54 * u);
    const w = g.measureText(s).width;
    g.fillStyle = "#1F1A22";
    g.fillText(s, right - w - 0.01 * u, cy);
    g.strokeStyle = "#FF5FA0";
    g.lineWidth = 0.005 * u;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(right - w - 0.01 * u, cy + 0.036 * u);
    g.quadraticCurveTo(right - w / 2, cy + 0.028 * u, right, cy + 0.034 * u);
    g.stroke();
    return;
  }
  if (skin === "pill") {
    g.font = `700 ${0.031 * u}px ${SANS}`;
    const s = cut(`♪ ${name}`, 0.42 * u);
    const w = g.measureText(s).width + 0.07 * u;
    g.fillStyle = "#1F1A22";
    g.beginPath();
    g.roundRect(right - w, cy - 0.04 * u, w, 0.08 * u, 0.04 * u);
    g.fill();
    g.fillStyle = "#FFFFFF";
    g.fillText(s, right - w + 0.035 * u, cy + 0.002 * u);
    return;
  }
  const thing = await pic(skin === "lp" ? "/stickers/vinyl.webp" : skin === "cd" ? "/bgm/cd.webp" : "/stickers/cassette.webp");
  const w = (skin === "tape" ? 0.175 : 0.126) * u;
  const gap = (skin === "lp" ? 0.039 : 0.024) * u;
  const max = 0.56 * u - w - gap;
  g.font = `700 ${0.035 * u}px ${SANS}`;
  const title = cut(t.title || name, max);
  const tw = g.measureText(title).width;
  g.font = `500 ${0.028 * u}px ${SANS}`;
  const artist = cut(t.artist, max);
  const x = right - Math.max(tw, g.measureText(artist).width) - gap - w;
  if (thing) {
    const h = (w * thing.height) / thing.width;
    g.drawImage(thing, x, cy - h / 2, w, h);
    const over = skin === "cd" ? await pic("/bgm/cd-print.webp") : skin === "lp" ? await pic("/bgm/arm.webp") : null;
    if (over && skin === "cd") g.drawImage(over, x + w * 0.136, cy - h / 2 + h * 0.129, w * 0.728, w * 0.728);
    if (over && skin === "lp") g.drawImage(over, x + w * 0.73, cy - h * 0.57, w * 0.4, (w * 0.4 * over.height) / over.width);
  }
  g.fillStyle = "#1F1A22";
  g.font = `700 ${0.035 * u}px ${SANS}`;
  g.fillText(title, x + w + gap, artist ? cy - 0.018 * u : cy);
  g.fillStyle = "#8A8088";
  g.font = `500 ${0.028 * u}px ${SANS}`;
  g.fillText(artist, x + w + gap, cy + 0.024 * u);
}
