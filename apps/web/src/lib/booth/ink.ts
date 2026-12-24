// 펜 · 글자 · 낙서가 같이 쓰는 잉크. 겹쳐 그은 선으로 빛 번짐을 만들어서
// 화면(SVG · CSS)과 저장 이미지(canvas)가 같고, 흐림 필터가 느린 폰에서도 가벼움

import { brightness, colorsOf } from "./color";

/** w: 선 굵기의 몇 배, dash: [선, 간격] (굵기의 몇 배) */
export type InkLayer = { color: string; w: number; alpha: number; dash?: [number, number]; shift?: number };
type Ink = { label: string; layers: (c: string) => InkLayer[] };

const solid = (color: string, w = 1, alpha = 1): InkLayer => ({ color, w, alpha });

/**
 * 바깥에서 안으로 갈수록 진해지는 겹선. 겹친 뒤의 진하기가 매끈한 곡선이 되게 겹마다 투명도를 계산해서 띠가 안 보임
 * from: 가장 바깥 굵기, to: 가장 안쪽 굵기, peak: 안쪽 진하기
 */
function glow(color: string, from: number, to: number, peak: number, n = 14): InkLayer[] {
  let under = 0;
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 1) / n; // 0 = 바깥, 1 = 안
    const target = peak * t * t * (3 - 2 * t);
    const alpha = (target - under) / (1 - under);
    under = target;
    return solid(color, from + (to - from) * (i / (n - 1)), alpha);
  });
}
/** 흰색을 섞어 연하게 */
const tint = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k)).join(" ")})`;
};

const shade = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * 0.55)).join(" ")})`;
};
/** 글자에 얹는 반짝이 결. 한 장이 글자 크기의 GLITTER_EM 배 */
export const GLITTER_TILE = "/stickers/glitter-tile.webp";
export const GLITTER_EM = 1.5;

export const INKS = {
  neon: { label: "네온", layers: (c) => [...glow(c, 4.6, 1.75, 0.95), solid(tint(c, 0.6), 1.3), solid("#FFFFFF", 1)] },
  light: { label: "하얀 빛", layers: () => [...glow("#FFFFFF", 4.4, 1.1, 0.8), solid("#FFFFFF", 0.8, 0.9)] },
  double: { label: "두 겹", layers: (c) => [solid(c, 2.1), solid("#FFFFFF", 1.05)] },
  cubic: {
    label: "큐빅",
    layers: (c) => [
      { color: "#7D8194", w: 1.75, alpha: 1, dash: [0, 1.95] },
      { color: tint(c, 0.72), w: 1.5, alpha: 1, dash: [0, 1.95] },
      { color: "#FFFFFF", w: 0.7, alpha: 1, dash: [0, 1.95], shift: -0.18 },
    ],
  },
  pearl: {
    label: "진주",
    layers: (c) => [
      { color: c, w: 1.7, alpha: 1, dash: [0, 1.75] },
      { color: "#FFFFFF", w: 1.35, alpha: 0.86, dash: [0, 1.75] },
      { color: "#FFFFFF", w: 0.55, alpha: 1, dash: [0, 1.75] },
    ],
  },
  glitter: {
    label: "글리터",
    layers: (c) => [
      solid(c, 1.6, 0.8),
      { color: "#FFFFFF", w: 0.42, alpha: 1, dash: [0, 1.1] },
      { color: "#FFE58A", w: 0.3, alpha: 1, dash: [0, 0.73], shift: 0.4 },
      { color: "#FFFFFF", w: 0.7, alpha: 0.95, dash: [0, 4.3], shift: 1.9 },
    ],
  },
  plain: { label: "기본", layers: (c) => [solid(c)] },
  marker: { label: "형광펜", layers: (c) => [solid(tint(c, 0.25), 2.4, 0.38)] },
} satisfies Record<string, Ink>;
export type InkId = keyof typeof INKS;
export const INK_IDS = Object.keys(INKS) as InkId[];

/** 예전에 그린 선은 ink 값이 없음 -> 기본 */
export const inkLayers = (ink: InkId | undefined, color: string): InkLayer[] => (INKS[ink ?? "plain"] ?? INKS.plain).layers(color);

/** 여러 색을 이은 잉크: 색마다 만든 겹을 한 겹씩 모음. 겹의 모양은 색과 상관없이 같음 */
export function mixLayers(ink: InkId | undefined, color: string): (InkLayer & { colors: string[] })[] {
  const each = colorsOf(color).map((c) => inkLayers(ink, c));
  return each[0].map((l, i) => ({ ...l, colors: each.map((e) => e[i].color) }));
}
/** 색이 한 바퀴 도는 거리의 방향 (비스듬히). 가로로 써도 세로로 그어도 색이 바뀌게 */
export const MIX_DIR = [0.86, 0.51] as const;
/** 판 가로에 견준 한 바퀴의 길이 */
export const MIX_SPAN = 0.45;

/** g 의 진하기(globalAlpha)는 1 이라고 봄. span = 여러 색이 한 바퀴 도는 길이, reach = 색을 칠할 가장 먼 거리 */
export function strokeInk(g: CanvasRenderingContext2D, d: string, width: number, ink: InkId | undefined, color: string, span = 100, reach = 200) {
  const path = new Path2D(d);
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  const paint = (colors: string[]) => {
    if (colors.every((c) => c === colors[0])) return colors[0];
    const turns = Math.ceil(reach / span);
    const grad = g.createLinearGradient(0, 0, MIX_DIR[0] * span * turns, MIX_DIR[1] * span * turns);
    for (let i = 0; i <= turns * colors.length; i++) grad.addColorStop(i / (turns * colors.length), colors[i % colors.length]);
    return grad;
  };
  for (const l of mixLayers(ink, color)) {
    g.globalAlpha = l.alpha;
    g.strokeStyle = paint(l.colors);
    g.lineWidth = width * l.w;
    // 길이 0 인 선은 canvas 가 안 그리는 브라우저가 있어서 아주 짧게
    g.setLineDash(l.dash ? [Math.max(0.01, l.dash[0] * width), l.dash[1] * width] : []);
    g.lineDashOffset = -(l.shift ?? 0) * width;
    g.stroke(path);
  }
  g.restore();
}

// ---------- 글자 ----------
/** 글자 밑에 까는 종이: cut 오려 붙인 조각 · marker 형광펜 · label 색 라벨. 줄마다 하나씩 */
export type TextPaper = "cut" | "marker" | "label";
type TextInk = { label: string; glitter?: true; paper?: TextPaper; fill: (c: string) => string; layers: (c: string) => InkLayer[] };
const rim = (c: string) => (brightness(c) > 0.93 ? "#1F1A22" : "#FFFFFF");
/** w 는 글자 크기의 비율 */
export const TEXT_INKS = {
  neon: { label: "네온", fill: () => "#FFFFFF", layers: (c) => [...glow(c, 0.42, 0.17, 0.95), solid(tint(c, 0.6), 0.08), solid("#FFFFFF", 0.035)] },
  light: { label: "하얀 빛", fill: () => "#FFFFFF", layers: () => [...glow("#FFFFFF", 0.36, 0.1, 0.75), solid("#FFFFFF", 0.04)] },
  double: { label: "두 겹", fill: (c) => c, layers: (c) => [solid(brightness(c) > 0.93 ? "#1F1A22" : c, 0.34), solid(rim(c), 0.19)] },
  glitter: { label: "글리터", glitter: true, fill: (c) => c, layers: (c) => [solid("#1F1A22", 0.4), solid("#FFFFFF", 0.33), solid(shade(c), 0.13)] },
  plain: { label: "기본", fill: (c) => c, layers: () => [] },
  marker: { label: "형광펜", paper: "marker", fill: () => "#1F1A22", layers: () => [] },
  cut: { label: "오려 붙이기", paper: "cut", fill: (c) => (brightness(c) > 0.93 ? "#1F1A22" : c), layers: () => [] },
  label: { label: "라벨", paper: "label", fill: (c) => (brightness(c) > 0.72 ? "#1F1A22" : "#FFFFFF"), layers: () => [] },
  sticker: { label: "스티커", fill: (c) => c, layers: (c) => [solid(rim(c), 0.16)] },
} satisfies Record<string, TextInk>;
export type TextInkId = keyof typeof TEXT_INKS;
export const TEXT_INK_IDS = Object.keys(TEXT_INKS) as TextInkId[];
export const textInk = (id: TextInkId | undefined): TextInk => TEXT_INKS[id ?? "sticker"] ?? TEXT_INKS.sticker;

/** 글자 밑 종이의 모양 (글자 크기 = 1). x · y 는 글자 줄 밖으로 나가는 폭, top 은 줄 위에서 띄우는 만큼 */
export const TEXT_PAPER: Record<TextPaper, { x: number; h: number; top: number; line: number; fill: (c: string) => string }> = {
  cut: { x: 0.24, h: 1.2, top: 0.1, line: 1.4, fill: () => "#FEFCF8" },
  marker: { x: 0.16, h: 0.62, top: 0.56, line: 1.36, fill: (c) => (c === "#1F1A22" || c === "#FFFFFF" ? "#FFD3E2" : tint(c, 0.62)) },
  label: { x: 0.34, h: 1.24, top: 0.08, line: 1.4, fill: (c) => c },
};
/** 라벨은 바탕이 한 줄로 이어지므로 글자색을 하나로. 밝은 색이 섞였으면 검정 */
export const letterFill = (t: { paper?: TextPaper; fill: (c: string) => string }, color: string, letter: string) => t.fill(t.paper === "label" ? colorsOf(color).reduce((a, b) => (brightness(b) > brightness(a) ? b : a)) : letter);
/** 줄마다 조금씩 삐뚤게 (도) · 옆으로 (글자 크기의 배) */
export const lineTilt = (paper: TextPaper | undefined, i: number) => (paper === "cut" ? [-1.4, 1.1, -0.6, 1.6, -1][i % 5] : paper === "marker" ? -0.5 : 0);
export const textLine = (paper: TextPaper | undefined) => (paper ? TEXT_PAPER[paper].line : 1.15);
