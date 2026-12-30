"use client";

// 꾸미기 데이터 + 저장 이미지에 그리기. 화면(DecoBoard)과 같은 계산을 써서 보이는 그대로 저장됨

import { fontInfo, readyFont, type DecoFont } from "./fonts";
import { loadImage } from "@/lib/image";
import { stickerUrl } from "@/lib/stickers";
import { colorsOf, isMix, letterColors, letters } from "./color";
import { DOODLES, doodleLine, type DoodleId } from "./doodles";
import { GLITTER_EM, GLITTER_TILE, MIX_SPAN, TEXT_PAPER, letterFill, lineTilt, strokeInk, textInk, textLine, type InkId, type TextInkId } from "./ink";

/** 판 위에 놓인 것의 자리. x · y 는 판 크기의 0~1(가운데 기준), size 는 판 가로의 비율, rotation 은 도(°) */
export type Placement = { x: number; y: number; size: number; rotation: number; /** 좌우로 뒤집음 */ flip?: boolean };

export type DecoContent =
  | { kind: "sticker"; sticker: string }
  | { kind: "text"; text: string; color: string; font: DecoFont; ink?: TextInkId }
  | { kind: "doodle"; doodle: DoodleId; color: string; ink: InkId };
/** cut 이 있으면 그 컷 안에서 꾸민 것: 컷 밖으로 나간 부분은 안 보임 */
export type DecoItem = Placement & { id: string; cut?: number } & DecoContent;
export type PenStroke = { color: string; width: number; ink?: InkId; points: [number, number][]; cut?: number }; // width 도 판 가로의 비율
export type Deco = { items: DecoItem[]; strokes: PenStroke[] };
export const EMPTY_DECO: Deco = { items: [], strokes: [] };

export { DECO_FONTS, DIARY_FONT, loadDecoFonts, type DecoFont } from "./fonts";
export const DECO_COLORS = ["#FF4FA0", "#A66BFF", "#38A8FF", "#2CCB9A", "#FFB800", "#FF6A4D", "#FFFFFF", "#1F1A22"];

export const newId = () => Math.random().toString(36).slice(2, 10);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export type ItemAct = "remove" | "copy" | "flip" | "up" | "down" | "smaller" | "bigger";
/** 판 가로에 견준 폭. 글자의 size 는 한 글자 크기라 줄 길이를 곱함 */
const spread = (it: Placement) => ("text" in it && typeof it.text === "string" ? it.size * Math.max(...it.text.split("\n").map((l) => l.length)) * 0.8 : it.size);
const touching = (a: Placement, b: Placement) => Math.hypot(a.x - b.x, a.y - b.y) < (spread(a) + spread(b)) / 2;
/** 고른 것 하나를 바꾼 목록과, 그다음에 고른 상태로 둘 것 */
export function actOn<T extends Placement & { id: string }>(items: T[], id: string, act: ItemAct): { items: T[]; selected: string | null } {
  const it = items.find((i) => i.id === id);
  if (!it) return { items, selected: null };
  const rest = items.filter((i) => i !== it);
  if (act === "remove") return { items: rest, selected: null };
  if (act === "flip") return { items: items.map((i) => (i === it ? { ...it, flip: !it.flip } : i)), selected: id };
  if (act === "up" || act === "down") {
    // 겹쳐 있는 것 하나를 넘어감. 떨어져 있는 것과 순서를 바꾸면 눌러도 달라지는 게 안 보임
    const at = items.indexOf(it);
    const way = act === "up" ? 1 : -1;
    let to = at + way;
    while (items[to] && !touching(items[to], it)) to += way;
    if (!items[to]) return { items, selected: id };
    rest.splice(to, 0, it);
    return { items: rest, selected: id };
  }
  if (act === "copy") {
    const twin = { ...it, id: newId(), x: clamp(it.x + 0.06, 0, 1), y: clamp(it.y + 0.05, 0, 1) };
    return { items: [...items, twin], selected: twin.id };
  }
  return { items: items.map((i) => (i === it ? { ...it, size: clamp(it.size * (act === "bigger" ? 1.12 : 1 / 1.12), Math.min(smallest(it), it.size), 1.2) } : i)), selected: id };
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

/** 가장 작게 줄일 수 있는 크기. 글자의 size 는 한 글자의 크기라 그림보다 훨씬 작아야 함 */
export const smallest = (it: object) => ("kind" in it && it.kind === "text" ? 0.012 : 0.05);

let ruler: CanvasRenderingContext2D | null = null;
/** 글자 한 줄의 폭 (글자 크기 = 1). 글씨체마다 폭이 달라서 실제로 재고, 못 재면 어림 */
function lineWidth(line: string, font: DecoFont) {
  if (typeof document !== "undefined") ruler ??= document.createElement("canvas").getContext("2d");
  if (!ruler) return Array.from(line).reduce((w, ch) => w + (/[ -~]/.test(ch) ? 0.48 : 0.9), 0);
  const { weight, css } = fontInfo(font);
  ruler.font = `${weight} 100px ${css}`;
  return ruler.measureText(line).width / 100;
}
/** 여러 줄 글자가 판 가로의 max 안에 들어가는 크기 */
export const fitText = (text: string, font: DecoFont, max = 0.85, biggest = 0.1) => Math.min(biggest, max / Math.max(0.5, ...text.split("\n").map((l) => lineWidth(l, font))));

const READABLE = 0.06;
/** 긴 글은 읽을 수 있는 크기가 될 때까지 줄을 나눔. 낱말에서 나누고, 직접 바꾼 줄은 그대로 둠 */
export function layText(text: string, font: DecoFont, max = 0.85, biggest = 0.1): { text: string; size: number } {
  let best = { text, size: fitText(text, font, max, biggest) };
  const goal = Math.min(READABLE, biggest);
  const longest = Math.max(...text.split("\n").map((l) => lineWidth(l, font)));
  for (let n = 2; n <= 8 && best.size < goal; n++) {
    const wide = (longest / n) * 1.12;
    const lines = text.split("\n").flatMap((para) => {
      const out = [""];
      for (const word of para.split(/(?<= )/).flatMap((w) => (lineWidth(w, font) > wide ? Array.from(w) : [w]))) {
        if (out.at(-1) && lineWidth((out.at(-1)! + word).trimEnd(), font) > wide) out.push("");
        out[out.length - 1] += word;
      }
      return out.map((l) => l.trimEnd());
    });
    const next = { text: lines.join("\n"), size: fitText(lines.join("\n"), font, max, biggest) };
    if (next.size > best.size) best = next;
  }
  return best;
}

type Rect = { x: number; y: number; w: number; h: number };
/** cells 는 컷 자리 (px). 컷 안에서 꾸민 것을 자를 때 씀 */
export async function drawDeco(g: CanvasRenderingContext2D, deco: Deco, w: number, h: number, cells: Rect[] = []) {
  const crop = (cut?: number) => {
    const c = cut === undefined ? null : cells[cut];
    if (!c) return;
    g.beginPath();
    g.rect(c.x, c.y, c.w, c.h);
    g.clip();
  };
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const s of deco.strokes) {
    g.save();
    crop(s.cut);
    strokeInk(g, strokePath(s, w, h), s.width * w, s.ink, s.color, MIX_SPAN * w, w + h);
    g.restore();
  }
  for (const it of deco.items) {
    g.save();
    crop(it.cut);
    g.translate(it.x * w, it.y * h);
    g.rotate((it.rotation * Math.PI) / 180);
    if (it.flip) g.scale(-1, 1);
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
      const px = it.size * w;
      g.font = await readyFont(it.font, px, it.text);
      g.textAlign = "center";
      g.textBaseline = "middle";
      const t = textInk(it.ink);
      const lines = it.text.split("\n");
      const mixed = isMix(it.color);
      const tints = letterColors(it.text, it.color);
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
          const papers = colorsOf(it.color).map(p.fill);
          const sheet = g.createLinearGradient(-w / 2, 0, w / 2, 0);
          papers.forEach((c, k) => sheet.addColorStop(papers.length > 1 ? k / (papers.length - 1) : 0, c));
          g.fillStyle = mixed ? sheet : papers[0];
          g.fillRect(-w / 2, -step / 2 + p.top * px, w, p.h * px);
          g.restore();
        }
        // 색이 하나면 한 줄을 한 번에, 여러 색이면 한 글자씩. 자리는 앞 글자들까지의 폭
        const parts = mixed ? letters(text) : [text];
        const wide = g.measureText(text).width;
        const at = parts.map((_, k) => g.measureText(parts.slice(0, k).join("")).width - wide / 2);
        const color = (k: number) => (mixed ? tints[i][k] : colorsOf(it.color)[0]);
        const layers = parts.map((_, k) => t.layers(color(k)));
        g.textAlign = "left";
        for (let n = 0; n < (layers[0]?.length ?? 0); n++) {
          parts.forEach((ch, k) => {
            const l = layers[k][n];
            g.globalAlpha = l.alpha;
            g.strokeStyle = l.color;
            g.lineWidth = px * l.w;
            g.strokeText(ch, at[k], 0);
          });
        }
        g.globalAlpha = 1;
        parts.forEach((ch, k) => {
          g.fillStyle = letterFill(t, it.color, color(k));
          g.fillText(ch, at[k], 0);
        });
        g.textAlign = "center";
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
