"use client";

// 꾸미기 데이터 + 저장 이미지에 그리기. 화면(DecoBoard)과 같은 계산을 써서 보이는 그대로 저장됨

import { loadImage } from "@/lib/image";
import { stickerUrl } from "@/lib/stickers";
import { DOODLES, doodleLine, type DoodleId } from "./doodles";
import { GLITTER_EM, GLITTER_TILE, strokeInk, textInk, type InkId, type TextInkId } from "./ink";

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
  pen: { label: "손글씨", css: `"Nanum Pen Script", "Yomogi", "Gaegu", "Pretendard Variable", cursive`, weight: 400 },
  cute: { label: "꼬물", css: `"Gaegu", "Nanum Pen Script", "Pretendard Variable", cursive`, weight: 700 },
  round: { label: "통통", css: `"Bagel Fat One", "Mochiy Pop One", "Pretendard Variable", Pretendard, sans-serif`, weight: 400 },
  soft: { label: "동글", css: `"Gowun Dodum", "Pretendard Variable", Pretendard, sans-serif`, weight: 400 },
  bold: { label: "또렷", css: `"Pretendard Variable", Pretendard, sans-serif`, weight: 800 },
} as const;
export type DecoFont = keyof typeof DECO_FONTS;
export const DECO_COLORS = ["#FF4FA0", "#A66BFF", "#38A8FF", "#2CCB9A", "#FFB800", "#FF6A4D", "#FFFFFF", "#1F1A22"];

export const loadDecoFonts = () => Promise.all([import("@fontsource/nanum-pen-script/400.css"), import("@fontsource/gaegu/700.css"), import("@fontsource/yomogi/400.css"), import("@fontsource/mochiy-pop-one/400.css"), import("@fontsource/bagel-fat-one/400.css"), import("@fontsource/gowun-dodum/400.css")]).catch(() => {});

export const newId = () => Math.random().toString(36).slice(2, 10);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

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
      for (const l of t.layers(it.color)) {
        g.globalAlpha = l.alpha;
        g.strokeStyle = l.color;
        g.lineWidth = px * l.w;
        g.strokeText(it.text, 0, 0);
      }
      g.globalAlpha = 1;
      g.fillStyle = t.fill(it.color);
      g.fillText(it.text, 0, 0);
      if (t.glitter) {
        const tile = await loadImage(GLITTER_TILE);
        const pt = g.createPattern(tile, "repeat");
        if (pt) {
          pt.setTransform(new DOMMatrix().scale((px * GLITTER_EM) / tile.naturalWidth));
          g.fillStyle = pt;
          g.fillText(it.text, 0, 0);
        }
      }
    }
    g.restore();
  }
  g.restore();
}
