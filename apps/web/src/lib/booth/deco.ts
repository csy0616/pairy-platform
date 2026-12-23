"use client";

// 꾸미기 데이터 + 저장 이미지에 그리기. 화면(DecoBoard)과 같은 계산을 써서 보이는 그대로 저장됨

import { loadImage } from "@/lib/image";
import { stickerUrl } from "@/lib/stickers";
import { DOODLES, doodleLine, type DoodleId } from "./doodles";
import { GLITTER_EM, GLITTER_TILE, TEXT_PAPER, lineTilt, strokeInk, textInk, textLine, type InkId, type TextInkId } from "./ink";

/** 판 위에 놓인 것의 자리. x · y 는 판 크기의 0~1(가운데 기준), size 는 판 가로의 비율, rotation 은 도(°) */
export type Placement = { x: number; y: number; size: number; rotation: number };

export type DecoContent =
  | { kind: "sticker"; sticker: string }
  | { kind: "text"; text: string; color: string; font: DecoFont; ink?: TextInkId }
  | { kind: "doodle"; doodle: DoodleId; color: string; ink: InkId };
export type DecoItem = Placement & { id: string } & DecoContent;
export type PenStroke = { color: string; width: number; ink?: InkId; points: [number, number][] }; // width 도 판 가로의 비율
export type Deco = { items: DecoItem[]; strokes: PenStroke[] };
export const EMPTY_DECO: Deco = { items: [], strokes: [] };

export const DECO_FONTS = {
  pen: { label: "손글씨", css: `"Nanum Pen Script", "Yomogi", "Gaegu", "Pretendard Variable", cursive`, weight: 400, scale: 1 },
  cute: { label: "꼬물", css: `"Gaegu", "Nanum Pen Script", "Pretendard Variable", cursive`, weight: 700, scale: 1 },
  round: { label: "통통", css: `"Bagel Fat One", "Mochiy Pop One", "Pretendard Variable", Pretendard, sans-serif`, weight: 400, scale: 1 },
  soft: { label: "동글", css: `"Gowun Dodum", "Pretendard Variable", Pretendard, sans-serif`, weight: 400, scale: 1 },
  melody: { label: "멜로디", css: `"Hi Melody", "Gaegu", "Yomogi", cursive`, weight: 400, scale: 1.1 },
  gamja: { label: "감자꽃", css: `"Gamja Flower", "Gaegu", "Yomogi", cursive`, weight: 400, scale: 1.05 },
  story: { label: "동화책", css: `"Poor Story", "Gowun Dodum", "Pretendard Variable", sans-serif`, weight: 400, scale: 1 },
  dongle: { label: "동그리", css: `"Dongle", "Gowun Dodum", "Pretendard Variable", sans-serif`, weight: 400, scale: 1.5 },
  batang: { label: "바탕", css: `"Gowun Batang", "Noto Serif KR", serif`, weight: 700, scale: 0.88 },
  bold: { label: "또렷", css: `"Pretendard Variable", Pretendard, sans-serif`, weight: 800, scale: 1 },
} as const;
/** scale = 같은 크기로 보이게 맞춘 값 (일기에서 씀) */
export type DecoFont = keyof typeof DECO_FONTS;
export const DECO_COLORS = ["#FF4FA0", "#A66BFF", "#38A8FF", "#2CCB9A", "#FFB800", "#FF6A4D", "#FFFFFF", "#1F1A22"];

export const loadDecoFonts = () => Promise.all([import("@fontsource/nanum-pen-script/400.css"), import("@fontsource/gaegu/700.css"), import("@fontsource/yomogi/400.css"), import("@fontsource/mochiy-pop-one/400.css"), import("@fontsource/bagel-fat-one/400.css"), import("@fontsource/gowun-dodum/400.css"), import("@fontsource/hi-melody/400.css"), import("@fontsource/gamja-flower/400.css"), import("@fontsource/poor-story/400.css"), import("@fontsource/dongle/400.css"), import("@fontsource/gowun-batang/700.css")]).catch(() => {});

export const newId = () => Math.random().toString(36).slice(2, 10);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export type ItemAct = "remove" | "copy" | "front" | "back" | "smaller" | "bigger";
/** 고른 것 하나를 바꾼 목록과, 그다음에 고른 상태로 둘 것 */
export function actOn<T extends Placement & { id: string }>(items: T[], id: string, act: ItemAct): { items: T[]; selected: string | null } {
  const it = items.find((i) => i.id === id);
  if (!it) return { items, selected: null };
  const rest = items.filter((i) => i !== it);
  if (act === "remove") return { items: rest, selected: null };
  if (act === "front") return { items: [...rest, it], selected: id };
  if (act === "back") return { items: [it, ...rest], selected: id };
  if (act === "copy") {
    const twin = { ...it, id: newId(), x: clamp(it.x + 0.06, 0, 1), y: clamp(it.y + 0.05, 0, 1) };
    return { items: [...items, twin], selected: twin.id };
  }
  return { items: items.map((i) => (i === it ? { ...it, size: clamp(it.size * (act === "bigger" ? 1.12 : 1 / 1.12), 0.05, 1.2) } : i)), selected: id };
}

/** 펜 선을 부드러운 곡선으로 (화면은 SVG path, 저장은 Path2D 로 같은 문자열을 씀) */
export function strokePath(s: PenStroke, w: number, h: number) {
  const p = s.points.map(([x, y]) => [x * w, y * h]);
  if (!p.length) return "";
  if (p.length === 1) return `M${p[0][0]} ${p[0][1]}l.01 0`;
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${p[i][0]} ${p[i][1]} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`;
  const last = p[p.length - 1];
  return `${d}L${last[0]} ${last[1]}`;
}

/** 여러 줄 글자가 판 가로의 max 안에 들어가는 크기 */
export const fitText = (text: string, max = 0.85, biggest = 0.1) => Math.min(biggest, max / Math.max(1, ...text.split("\n").map((l) => Array.from(l).reduce((w, ch) => w + (/[ -~]/.test(ch) ? 0.48 : 0.9), 0))));

export async function drawDeco(g: CanvasRenderingContext2D, deco: Deco, w: number, h: number) {
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const s of deco.strokes) strokeInk(g, strokePath(s, w, h), s.width * w, s.ink, s.color);
  for (const it of deco.items) {
    g.save();
    g.translate(it.x * w, it.y * h);
    g.rotate((it.rotation * Math.PI) / 180);
    if (it.kind === "sticker") {
      const img = await loadImage(stickerUrl(it.sticker));
      const iw = it.size * w;
      const ih = (iw * img.naturalHeight) / img.naturalWidth;
      g.drawImage(img, -iw / 2, -ih / 2, iw, ih);
    } else if (it.kind === "doodle") {
      const k = (it.size * w) / 100;
      g.scale(k, k);
      g.translate(-50, -50);
      strokeInk(g, DOODLES[it.doodle].d, doodleLine(it.doodle), it.ink, it.color);
    } else {
      const f = DECO_FONTS[it.font];
      const px = it.size * w;
      const font = `${f.weight} ${px}px ${f.css}`;
      await document.fonts.load(font, it.text).catch(() => {});
      g.font = font;
      g.textAlign = "center";
      g.textBaseline = "middle";
      const t = textInk(it.ink);
      const lines = it.text.split("\n");
      const step = textLine(t.paper) * px;
      const tile = t.glitter ? g.createPattern(await loadImage(GLITTER_TILE), "repeat") : null;
      tile?.setTransform(new DOMMatrix().scale((px * GLITTER_EM) / 512));
      lines.forEach((text, i) => {
        g.save();
        g.translate(0, (i - (lines.length - 1) / 2) * step);
        g.rotate((lineTilt(t.paper, i) * Math.PI) / 180);
        if (t.paper && text) {
          const p = TEXT_PAPER[t.paper];
          const w = g.measureText(text).width + p.x * 2 * px;
          g.save();
          if (t.paper === "cut") {
            g.shadowColor = "rgba(40,24,32,0.32)";
            g.shadowBlur = px * 0.12;
            g.shadowOffsetY = px * 0.05;
          }
          g.fillStyle = p.fill(it.color);
          g.fillRect(-w / 2, -step / 2 + p.top * px, w, p.h * px);
          g.restore();
        }
        for (const l of t.layers(it.color)) {
          g.globalAlpha = l.alpha;
          g.strokeStyle = l.color;
          g.lineWidth = px * l.w;
          g.strokeText(text, 0, 0);
        }
        g.globalAlpha = 1;
        g.fillStyle = t.fill(it.color);
        g.fillText(text, 0, 0);
        if (tile) {
          g.fillStyle = tile;
          g.fillText(text, 0, 0);
        }
        g.restore();
      });
    }
    g.restore();
  }
  g.restore();
}
