"use client";

// 메모지 · 폴더 · 종이 소품 그리기. 화면과 저장 이미지가 같은 함수를 씀 (u = 가로의 1/100)
//   리본 · 큐빅 · 기계처럼 입체인 것은 real-draw.ts (3D 로 구운 그림), 평평한 종이는 여기와 object-draw.ts
//   모양 · 배치 · 문구는 모두 직접 디자인 (구조까지 레퍼런스와 다르게). 리본 · 거울 · 펜던트 · 꽃은 팀 에셋. 한 장에 장식은 하나만, 글씨와 줄은 한 가지 잉크색

import { loadImage, makeCanvas } from "@/lib/image";
import { loadDecoFonts } from "./booth/deco";
import { MEMOS, MEMO_TINTS, checkRows, dayNotes, readMonth, type Memo } from "./memo";
import { OBJECTS } from "./object-draw";
import { barcodeBars } from "./receipt";
import { REAL, realProp } from "./real-draw";

export type G = CanvasRenderingContext2D;
type Tint = (typeof MEMO_TINTS)[Memo["tint"]];
type Box = { x: number; y: number; w: number; h: number };
/** 손글씨: 영문은 마커, 한글은 나눔펜 */
export const HAND = `"Pairy Marker", "Nanum Pen Script", "Gaegu", "Yomogi", "Pretendard Variable", cursive`;
export const SANS = `"Pretendard Variable", Pretendard, sans-serif`;
export const SERIF = `"Gowun Batang", "Noto Serif KR", serif`;
/** 숫자와 영문 제목: 폭이 좁은 명조 (한글은 고운바탕) */
export const EDIT = `"Pairy Serif", "Gowun Batang", "Noto Serif KR", serif`;
/** 영수증에 찍히는 고정폭 */
export const MONO = `"Pairy Mono", ui-monospace, monospace`;
/** 액정 화면 */
export const PIXEL = `"Pairy Pixel", monospace`;
/** 타자기로 친 작은 글씨 (한글은 영수증 글꼴) */
export const TYPE = `"Pairy Type", "Pairy Mono", monospace`;
/** 획이 길게 뻗는 장식 필기체. 큰 제목 한 번만 */
export const FANCY = `"Pairy Flourish", "Pairy Script", cursive`;
export const SCRIPT = `"Pairy Script", "Nanum Pen Script", "Yomogi", cursive`;

const images = new Map<string, Promise<HTMLImageElement | null>>();
const image = (src: string) => {
  if (!images.has(src)) images.set(src, loadImage(src).catch(() => (images.delete(src), null)));
  return images.get(src)!;
};
let fonts: Promise<unknown> | null = null;
export const loadFonts = () =>
  (fonts ??= Promise.all([
    loadDecoFonts(),
    import("@fontsource/gowun-batang/700.css").catch(() => {}),
    new FontFace("Pairy Script", "url(/fonts/pinyon-script.woff2)").load().then((f) => document.fonts.add(f)).catch(() => {}),
    new FontFace("Pairy Serif", "url(/fonts/instrument-serif.woff2)").load().then((f) => document.fonts.add(f)).catch(() => {}),
    ...[["Pairy Mono", "pairy-mono"], ["Pairy Pixel", "pairy-pixel"], ["Pairy Marker", "reenie-beanie"], ["Pairy Type", "special-elite"], ["Pairy Flourish", "monsieur-la-doulaise"]].map(([name, file]) =>
      new FontFace(name, `url(/fonts/${file}.woff2)`).load().then((f) => document.fonts.add(f)).catch(() => {}),
    ),
    image("/textures/crumple.webp").then((i) => (crumple = i)),
    document.fonts.ready,
  ]));
/** 구긴 종이의 빛과 그늘만 담은 투명 그림 (직접 만듦) */
let crumple: HTMLImageElement | null = null;

// ---------- 도구 ----------
/** 늘 같은 무늬가 나오는 난수 (화면과 저장 이미지가 같아야 함) */
export const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
let grainTile: HTMLCanvasElement | null = null;
/** 종이 결. source-atop 이라 이미 그린 종이 위에만 얹힘 */
export function grain(g: G, w: number, h: number, alpha = 0.1) {
  if (!grainTile) {
    const [c, t] = makeCanvas(180, 180);
    const d = t.createImageData(180, 180);
    const r = seeded(7);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = r() < 0.5 ? 0 : 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = r() * 120;
    }
    t.putImageData(d, 0, 0);
    grainTile = c;
  }
  g.save();
  g.globalCompositeOperation = "source-atop";
  g.globalAlpha = alpha;
  g.scale(w / 600, w / 600);
  g.fillStyle = g.createPattern(grainTile, "repeat")!;
  g.fillRect(0, 0, 600, (600 * h) / w);
  g.restore();
}
export const rounded = (g: G, x: number, y: number, w: number, h: number, r: number | number[]) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
/** 한 줄 글씨. 폭을 넘으면 줄임 */
export function line(g: G, s: string, x: number, y: number, max: number, px: number, font: string, weight = 400, align: CanvasTextAlign = "left") {
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.font = `${weight} ${px}px ${font}`;
  const wide = g.measureText(s).width;
  if (wide > max) g.font = `${weight} ${(px * max) / wide}px ${font}`;
  g.fillText(s, x, y);
}
export function wrap(g: G, s: string, max: number) {
  const out: string[] = [];
  for (const para of s.split("\n")) {
    out.push("");
    for (const part of para.split(/(?<= )/).flatMap((p) => (g.measureText(p).width > max ? [...p] : [p]))) {
      if (g.measureText((out[out.length - 1] + part).trimEnd()).width > max && out[out.length - 1]) out.push("");
      out[out.length - 1] += part;
    }
  }
  return out.map((l) => l.trimEnd());
}
/** 칸에 들어갈 때까지 줄여서 여러 줄로. pitch 를 주면 공책 줄 위에 맞춰 씀 */
export function paragraph(g: G, s: string, b: Box, px: number, { font = HAND, weight = 400, align = "center" as CanvasTextAlign, lead = 1.2, pitch = 0 } = {}) {
  const t = s.trim();
  if (!t) return;
  let lines: string[];
  let step: number;
  do {
    g.font = `${weight} ${px}px ${font}`;
    lines = wrap(g, t, b.w);
    step = pitch ? Math.max(pitch, Math.ceil((px * 0.95) / pitch) * pitch) : px * lead;
  } while (lines.length * step > b.h * 1.001 && (px *= 0.93) > b.w * 0.03);
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  const x = align === "center" ? b.x + b.w / 2 : b.x;
  const y0 = pitch ? b.y + step - pitch * 0.2 : b.y + (b.h - lines.length * step) / 2 + step * 0.76;
  lines.forEach((l, i) => g.fillText(l, x, y0 + i * step));
}
export function put(g: G, img: HTMLImageElement | null, cx: number, cy: number, w: number, rot = 0) {
  if (!img) return;
  const h = (w * img.naturalHeight) / img.naturalWidth;
  g.save();
  g.translate(cx, cy);
  g.rotate((rot * Math.PI) / 180);
  g.shadowColor = "rgba(50,20,35,0.35)";
  g.shadowBlur = w * 0.05;
  g.shadowOffsetY = w * 0.025;
  g.drawImage(img, -w / 2, -h / 2, w, h);
  g.restore();
}
export function barcode(g: G, code: string, b: Box, upright = false) {
  const bars = barcodeBars(code);
  const unit = (upright ? b.h : b.w) / bars.reduce((s, [a, c]) => s + a + c, 0);
  let at = upright ? b.y : b.x;
  for (const [bar, gap] of bars) {
    if (upright) g.fillRect(b.x, at, b.w, bar * unit);
    else g.fillRect(at, b.y, bar * unit, b.h);
    at += (bar + gap) * unit;
  }
}
/** 종이에 비스듬히 드는 빛과 짧은 섬유. 이미 그린 종이 위에만 얹힘 */
export function paperLight(g: G, w: number, h: number, seed = 3, strength = 1) {
  g.save();
  g.globalCompositeOperation = "source-atop";
  const l = g.createLinearGradient(0, 0, w, h);
  l.addColorStop(0, `rgba(255,255,255,${0.34 * strength})`);
  l.addColorStop(0.45, "rgba(255,255,255,0)");
  l.addColorStop(1, `rgba(70,35,45,${0.09 * strength})`);
  g.fillStyle = l;
  g.fillRect(0, 0, w, h);
  const r = seeded(seed);
  g.lineWidth = w * 0.0011;
  for (let i = 0; i < 130 * strength; i++) {
    const [x, y, a, n] = [r() * w, r() * h, r() * 7, w * (0.008 + r() * 0.018)];
    g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,0.34)" : "rgba(90,50,60,0.12)";
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * n, y + Math.sin(a) * n, x + Math.cos(a + 0.7) * n * 1.6, y + Math.sin(a + 0.7) * n * 1.6);
    g.stroke();
  }
  g.restore();
  grain(g, w, h, 0.07);
}
/** 밝은 종이. 검정 종이는 그대로 검정 */
export const paperOf = (t: Tint, part: number) => (t === MEMO_TINTS.black ? t.base : `color-mix(in srgb, ${t.base} ${part}%, #ffffff)`);
/** 구겼다 편 종이. seed 마다 다른 자리를 오려 씀. 이미 그린 종이 위에만 얹힘 */
export function crinkle(g: G, w: number, h: number, seed: number, strength = 1) {
  if (!crumple) return;
  const r = seeded(seed * 977 + 5);
  r();
  const N = crumple.naturalWidth;
  const long = Math.max(w, h);
  const part = 0.74 + r() * 0.24;
  const [sw, sh] = [(N * part * w) / long, (N * part * h) / long];
  g.save();
  g.globalCompositeOperation = "source-atop";
  g.globalAlpha = Math.min(1, strength);
  g.imageSmoothingQuality = "high";
  if (r() < 0.5) {
    g.translate(w, h);
    g.rotate(Math.PI);
  }
  g.drawImage(crumple, r() * (N - sw), r() * (N - sh), sw, sh, 0, 0, w, h);
  g.restore();
}
/** 엇갈린 물방울 */
function polka(g: G, b: Box, gap: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  for (let y = b.y + gap / 4, k = 0; y < b.y + b.h + r; y += gap / 2, k++)
    for (let x = b.x + (k % 2 ? gap * 0.75 : gap / 4); x < b.x + b.w + r; x += gap) {
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, 7);
    }
  g.fill();
}
/** 골이 있는 흰 도트 리본 한 줄 (가로) */
function dotRibbon(g: G, x: number, y: number, w: number, h: number, dot: string, u: number) {
  g.save();
  g.shadowColor = "rgba(40,20,28,0.34)";
  g.shadowBlur = 1.1 * u;
  g.shadowOffsetY = 0.35 * u;
  const f = g.createLinearGradient(0, y, 0, y + h);
  for (const [at, c] of [[0, "#DDD6D5"], [0.12, "#FFFFFF"], [0.6, "#F7F3F2"], [0.88, "#FFFFFF"], [1, "#D9D1D0"]] as const) f.addColorStop(at, c);
  g.fillStyle = f;
  g.fillRect(x, y, w, h);
  g.restore();
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = "rgba(70,45,55,0.05)";
  for (let i = x; i < x + w; i += 0.42 * u) g.fillRect(i, y, 0.18 * u, h);
  polka(g, { x, y: y + h * 0.04, w, h }, h * 0.72, h * 0.085, dot);
  g.restore();
}
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** 펜으로 두른 동그라미. 처음과 끝이 살짝 어긋남 */
export function penCircle(g: G, x: number, y: number, r: number, color: string, wide: number, seed: number) {
  const f = seeded(seed * 97);
  f();
  const [a0, lean] = [-2 + f() * 0.8, (f() - 0.5) * 0.2];
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  g.strokeStyle = color;
  g.lineWidth = wide;
  g.lineCap = "round";
  g.beginPath();
  for (let i = 0; i <= 50; i++) {
    const a = a0 + (i / 50) * 6.75;
    const k = r * (0.95 + i * 0.0028);
    g.lineTo(Math.cos(a) * k * 1.12, Math.sin(a) * k * 0.92);
  }
  g.stroke();
  g.restore();
}
const isDark = (t: Tint) => t === MEMO_TINTS.black;
/** 손으로 그은 선: 살짝 떨리고 굵기가 바뀜 */
export function penLine(g: G, pts: readonly (readonly [number, number])[], wide: number, color: string, seed: number, upto = 1) {
  const r = seeded(seed * 131 + 7);
  r();
  // 점 사이를 부드럽게 (Catmull-Rom)
  const at = (i: number, k: number) => {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[Math.min(pts.length - 1, i + 1)], pts[Math.min(pts.length - 1, i + 2)]];
    return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * k + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * k * k + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * k * k * k));
  };
  const long = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  const each = Math.max(26, Math.ceil(long / (wide * 0.16) / (pts.length - 1)));
  const n = (pts.length - 1) * each;
  g.save();
  g.fillStyle = color;
  let press = 0.8;
  for (let i = 0; i <= n * upto; i++) {
    const s = i / n;
    const seg = Math.min(pts.length - 2, Math.floor(i / each));
    const [x, y] = at(seg, i / each - seg);
    press += (0.72 + r() * 0.5 - press) * (4 / each);
    const p = wide * press * Math.min(1, 0.35 + s * 7, 0.3 + (1 - s) * 5);
    g.beginPath();
    g.ellipse(x, y, p * 0.56, p * 0.4, -0.7, 0, 7);
    g.fill();
  }
  g.restore();
}
/** 손으로 친 체크. 줄마다 조금씩 다름 */
function penCheck(g: G, x: number, y: number, s: number, color: string, wide: number, seed: number) {
  const r = seeded(seed * 53 + 11);
  r();
  const j = (k: number) => (r() - 0.5) * s * k;
  penLine(g, [[x - s * 0.42 + j(0.1), y - s * 0.05 + j(0.1)], [x - s * 0.2, y + s * 0.16], [x - s * 0.04 + j(0.06), y + s * 0.42], [x + s * 0.24, y - s * 0.22 + j(0.1)], [x + s * 0.82 + j(0.2), y - s * 0.86 + j(0.16)]], wide, color, seed);
}
/** 종이를 손으로 찢은 가장자리 */
export function torn(g: G, x1: number, y1: number, x2: number, y2: number, rough: number, seed: number) {
  const r = seeded(seed);
  let d = 0;
  for (let i = 1; i <= 90; i++) {
    d = d * 0.72 + (r() - 0.5) * rough;
    const k = i / 90;
    g.lineTo(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k + d + Math.sin(k * 5 + seed) * rough * 1.6);
  }
}
/** 한글이면 손글씨, 영문이면 필기체 */
export const penOf = (s: string) => (/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(s) ? HAND : SCRIPT);
/** 앞면 가장자리를 볼록하게 */
function bevel(g: G, w: number, color = "90,40,62") {
  g.save();
  g.clip();
  g.shadowColor = `rgba(${color},0.55)`;
  g.shadowBlur = w * 0.05;
  g.lineWidth = w * 0.012;
  g.strokeStyle = `rgba(${color},0.16)`;
  g.stroke();
  g.restore();
}

/** 티켓: 얇은 테두리를 두른 두꺼운 종이. 왼쪽 조각은 뜯는 선으로 나뉘고, 글은 TICKET_TEXT 만큼 오른쪽부터 */
export const TICKET_TEXT = 19;
export function ticketPaper(g: G, w: number, h: number, paper: string, color: string, code: string, small: string) {
  const u = w / 100;
  const cut = 19 * u;
  g.fillStyle = paper;
  rounded(g, 0, 0, w, h, 0.9 * u);
  g.fill();
  crinkle(g, w, h, 5, paper === MEMO_TINTS.black.base ? 0.2 : 0.5);
  paperLight(g, w, h, 9);
  g.strokeStyle = color;
  g.lineWidth = 0.22 * u;
  g.strokeRect(1.7 * u, 1.7 * u, cut - 3 * u, h - 3.4 * u);
  g.strokeRect(cut + 1.3 * u, 1.7 * u, w - cut - 3 * u, h - 3.4 * u);
  g.save();
  g.globalCompositeOperation = "destination-out";
  for (let y = 0.8 * u; y < h; y += 1.5 * u) {
    g.beginPath();
    g.arc(cut, y, 0.4 * u, 0, 7);
    g.fill();
  }
  g.restore();
  g.save();
  g.translate(11 * u, h / 2);
  g.rotate(-Math.PI / 2);
  g.fillStyle = color;
  line(g, small, 0, 0, h - 8 * u, 9.4 * u, penOf(small), 400, "center");
  line(g, code, 0, 4.6 * u, h - 8 * u, 2.4 * u, SANS, 500, "center");
  g.restore();
}

// ---------- 종류마다 ----------
type Draw = (g: G, m: Memo, w: number, h: number, t: (typeof MEMO_TINTS)[Memo["tint"]], art: Record<string, HTMLImageElement | null>) => void;
const ART = { bow: "/stickers/satinbow.webp", pin: "/stickers/charmpin.webp", charm: "/stickers/starcharm.webp", earphones: "/stickers/earphones.webp" };

const DRAW: Partial<Record<Memo["style"], Draw>> = {
  // 모눈 노트: 손으로 찢은 아래쪽, 날개 옷핀으로 꽂음
  spring(g, m, w, h, t, art) {
    const u = w / 100;
    const top = 15 * u;
    const sheet = (o: number) => {
      g.beginPath();
      g.moveTo(1.5 * u, top);
      g.lineTo(w - 1.5 * u, top);
      g.lineTo(w - 1.5 * u, h - 11 * u - o);
      torn(g, w - 1.5 * u, h - 11 * u - o, 1.5 * u, h - 4 * u - o, 1.5 * u, 77);
      g.closePath();
    };
    // 찢긴 단면은 흰 섬유
    g.fillStyle = "#FFFDFC";
    sheet(0);
    g.fill();
    g.save();
    sheet(1.5 * u);
    g.clip();
    g.fillStyle = paperOf(t, 55);
    g.fillRect(0, 0, w, h);
    g.fillStyle = `${t.deep}42`;
    for (let y = top + 6 * u; y < h; y += 6 * u) g.fillRect(0, y, w, 0.24 * u);
    for (let x = 5 * u; x < w; x += 6 * u) g.fillRect(x, 0, 0.24 * u, h);
    g.restore();
    crinkle(g, w, h, 21, isDark(t) ? 0.2 : 0.55);
    paperLight(g, w, h, 12);
    g.fillStyle = t.ink;
    paragraph(g, m.text, { x: 9 * u, y: top + 17 * u, w: 82 * u, h: h - top - 36 * u }, 11 * u, { align: "left", pitch: 12 * u });
    put(g, art.pin, 27 * u, 17.2 * u, 41 * u, -4);
  },

  // 도트 폴더: 검은 도트 천으로 싼 책등과 매끈한 앞판. 앞판에는 이름표 한 장
  dotfolder(g, m, w, h, t) {
    const u = w / 100;
    const cloth = 31 * u;
    const dark = t === MEMO_TINTS.black || t === MEMO_TINTS.pink || t === MEMO_TINTS.white;
    // 오른쪽으로 비어져 나온 속지 두 장
    for (const [o, c] of [[0, "#F1ECEB"], [1.1, "#FFFDFC"]] as const) {
      g.fillStyle = c;
      g.fillRect(4 * u, (2.4 + o) * u, w - (4 + o) * u, h - (4.8 + o * 2) * u);
    }
    const front = () => rounded(g, 0, 0, w - 2.6 * u, h, [1.4 * u, 3 * u, 3 * u, 1.4 * u]);
    g.save();
    g.shadowColor = "rgba(40,20,28,0.32)";
    g.shadowBlur = 1.2 * u;
    g.fillStyle = paperOf(t, 92);
    front();
    g.fill();
    g.restore();
    paperLight(g, w, h, 14);
    g.save();
    front();
    g.clip();
    g.shadowColor = "rgba(30,12,20,0.4)";
    g.shadowBlur = 1.4 * u;
    g.fillStyle = dark ? "#211E20" : t.ink;
    g.fillRect(0, 0, cloth, h);
    g.shadowColor = "transparent";
    g.beginPath();
    g.rect(0, 0, cloth, h);
    g.clip();
    polka(g, { x: 0, y: 0, w: cloth, h }, 8.4 * u, 0.72 * u, "#FBF7F6");
    g.fillStyle = "rgba(255,255,255,0.035)";
    for (let y = 0; y < h; y += 0.5 * u) g.fillRect(0, y, cloth, 0.2 * u);
    g.restore();
    front();
    bevel(g, w, "50,28,36");
    // 오른쪽 아래에 테이프로 붙인 이름표
    g.save();
    g.translate(66 * u, h * 0.62);
    g.rotate(-0.035);
    const both = !!m.text.trim();
    const [lw, lh] = [54 * u, (both ? 27 : 20) * u];
    const [label, k] = makeCanvas(lw, lh);
    k.fillStyle = "#FCFAF8";
    k.fillRect(0, 0, lw, lh);
    crinkle(k, lw, lh, 26, 0.4);
    grain(k, lw, lh, 0.08);
    k.fillStyle = "#231D20";
    const title = m.title || "do not open";
    line(k, title, lw / 2, (both ? 14 : 13) * u, lw - 8 * u, (penOf(title) === HAND ? 9 : 8.6) * u, penOf(title) === HAND ? EDIT : TYPE, 400, "center");
    paragraph(k, m.text, { x: 5 * u, y: 16.4 * u, w: lw - 10 * u, h: 8 * u }, 4.4 * u, { font: penOf(m.text) === HAND ? EDIT : TYPE, lead: 1.2 });
    g.shadowColor = "rgba(40,18,28,0.34)";
    g.shadowBlur = 1.2 * u;
    g.shadowOffsetY = 0.4 * u;
    g.drawImage(label, -lw / 2, -lh / 2);
    g.shadowColor = "transparent";
    for (const [x, a2] of [[-25, -0.7], [25, 0.62]] as const) {
      g.save();
      g.translate(x * u, -lh / 2 + 1.4 * u);
      g.rotate(a2);
      g.fillStyle = "rgba(255,255,255,0.6)";
      g.fillRect(-6 * u, -1.8 * u, 12 * u, 3.6 * u);
      g.fillStyle = "rgba(120,80,95,0.1)";
      g.fillRect(-6 * u, -1.8 * u, 12 * u, 0.3 * u);
      g.restore();
    }
    g.restore();
  },

  // 리본 봉투: 뾰족한 뚜껑을 가로 새틴 띠로 묶고 매듭은 오른쪽. 글은 왼쪽 아래 주소 자리
  ribbonfolder(g, m, w, h, t, art) {
    const u = w / 100;
    const body = () => rounded(g, 0, 0, w, h, 1.1 * u);
    g.fillStyle = `color-mix(in srgb, ${t.base} 88%, ${t.deep})`;
    body();
    g.fill();
    crinkle(g, w, h, 23, t === MEMO_TINTS.black ? 0.16 : 0.55);
    paperLight(g, w, h, 23);
    // 옆날개가 접힌 선
    g.strokeStyle = `${t.ink}24`;
    g.lineWidth = 0.25 * u;
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(46 * u, 38 * u);
    g.moveTo(w, h);
    g.lineTo(54 * u, 38 * u);
    g.stroke();
    const [flap, f] = makeCanvas(w, h);
    f.fillStyle = `color-mix(in srgb, ${t.base} 80%, ${t.deep})`;
    f.beginPath();
    f.moveTo(0, 0);
    f.lineTo(w, 0);
    f.lineTo(w, 1.5 * u);
    f.quadraticCurveTo(76 * u, 26 * u, 53 * u, 45 * u);
    f.quadraticCurveTo(50 * u, 47.4 * u, 47 * u, 45 * u);
    f.quadraticCurveTo(24 * u, 26 * u, 0, 1.5 * u);
    f.closePath();
    f.fill();
    crinkle(f, w, h, 41, t === MEMO_TINTS.black ? 0.16 : 0.45);
    paperLight(f, w, h, 41);
    g.save();
    body();
    g.clip();
    g.shadowColor = "rgba(60,20,35,0.42)";
    g.shadowBlur = 2.6 * u;
    g.shadowOffsetY = 0.7 * u;
    g.drawImage(flap, 0, 0);
    g.restore();
    dotRibbon(g, 0, 29.4 * u, w, 6.4 * u, "#2A2427", u);
    put(g, art.bow, 77 * u, 45 * u, 35 * u, -3);
    g.fillStyle = t.ink;
    const both = !!m.title && !!m.text.trim();
    if (m.title) line(g, m.title, 6.5 * u, (both ? 60 : 69) * u, 50 * u, 14 * u, penOf(m.title));
    paragraph(g, m.text, { x: 6.8 * u, y: (both ? 62 : 52) * u, w: 50 * u, h: h - (both ? 65 : 56) * u }, 4.8 * u, { font: SERIF, align: "left", lead: 1.35 });
  },

  // Today list: 크게 흘려 쓴 제목, 손으로 그린 동그라미와 체크. "✓ " 로 시작하는 줄은 끝낸 일
  order(g, m, w, h, t) {
    const u = w / 100;
    const mark = isDark(t) ? "#E3A9B6" : `color-mix(in srgb, ${t.deep} 78%, #C21F4E)`;
    g.beginPath();
    g.moveTo(0, 2 * u);
    torn(g, 0, 2 * u, w, 2 * u, 0.7 * u, 19);
    g.lineTo(w, h - 2.4 * u);
    torn(g, w, h - 2.4 * u, 0, h - 2.4 * u, 1 * u, 45);
    g.closePath();
    g.fillStyle = t === MEMO_TINTS.pink ? "#F8F3F1" : paperOf(t, 34);
    g.fill();
    crinkle(g, w, h, 63, isDark(t) ? 0.2 : 0.68);
    paperLight(g, w, h, 31);
    const title = m.title || "Today list";
    g.save();
    g.translate(6 * u, 29 * u);
    g.rotate(-0.075);
    g.fillStyle = t.ink;
    line(g, title, 0, 0, 87 * u, (penOf(title) === HAND ? 23 : 31) * u, penOf(title));
    g.restore();
    // 제목 아래 휘갈긴 밑줄
    penLine(g, [[9 * u, 38.5 * u], [34 * u, 35.4 * u], [66 * u, 33.4 * u], [91 * u, 32 * u], [70 * u, 35.6 * u], [44 * u, 38.4 * u], [58 * u, 38.2 * u], [79 * u, 36.8 * u]], 0.95 * u, mark, 4);
    g.font = `400 ${11 * u}px ${HAND}`;
    const rows = checkRows(m.text).flatMap((r, i) => wrap(g, r.text, 71 * u).map((text, k) => ({ ...r, text, i, head: !k })));
    const blank = 5;
    const n = Math.max(rows.length, blank);
    const step = Math.min(17 * u, (h - 55 * u) / n);
    const top = 44 * u;
    for (let i = 0; i < n; i++) {
      const row = rows[i];
      const cy = top + (i + 0.5) * step;
      const s = Math.min(8.4 * u, step * 0.62);
      if (!row || row.head) penCircle(g, 13 * u, cy, s * 0.5, t.ink, 0.42 * u, i + 3);
      if (!row) {
        penLine(g, [[23 * u, cy + s * 0.44], [48 * u, cy + s * 0.38], [72 * u, cy + s * 0.47], [91 * u, cy + s * 0.4]], 0.3 * u, `color-mix(in srgb, ${t.ink} 42%, transparent)`, i + 9);
        continue;
      }
      const px = Math.min(11 * u, step * 0.8);
      g.fillStyle = row.done ? `color-mix(in srgb, ${t.ink} 52%, transparent)` : t.ink;
      line(g, row.text, 23 * u, cy + px * 0.32, 71 * u, px, HAND);
      const wide = Math.min(71 * u, g.measureText(row.text).width);
      if (!row.done) continue;
      penLine(g, [[21.4 * u, cy + 0.9 * u], [23 * u + wide * 0.35, cy - 0.5 * u], [23 * u + wide * 0.7, cy + 0.7 * u], [25 * u + wide, cy - 0.9 * u]], 0.5 * u, mark, row.i + 20);
      if (row.head) penCheck(g, 13 * u, cy - s * 0.1, s * 1.15, mark, 1.5 * u, row.i + 2);
    }
    // 다 끝내면 하트 낙서
    const all = checkRows(m.text);
    if (all.length && all.every((r) => r.done)) {
      const [x, y, r] = [85 * u, h - 13 * u, 6.4 * u];
      penLine(g, [[x, y + r], [x - r * 1.15, y - r * 0.1], [x - r * 0.62, y - r * 0.92], [x, y - r * 0.2], [x + r * 0.7, y - r * 0.95], [x + r * 1.1, y - r * 0.05], [x + r * 0.05, y + r * 1.08]], 1 * u, mark, 33);
    }
  },

  // 투명 폴더: 뿌연 비닐 안에 종이 세 장. 앞판 가운데를 엄지 모양으로 팜
  glassfolder(g, m, w, h, t, art) {
    const u = w / 100;
    const k = isDark(t) ? { back: "#3A3437", glass: "rgba(38,33,36,0.62)", edge: "rgba(255,255,255,0.4)" } : { back: `color-mix(in srgb, ${t.base} 40%, ${t.deep})`, glass: `color-mix(in srgb, ${t.base} 66%, transparent)`, edge: "rgba(255,255,255,0.95)" };
    const [c, b] = makeCanvas(w, h);
    const main = g;
    g = b;
    const back = g.createLinearGradient(0, 8 * u, 0, h);
    back.addColorStop(0, k.back);
    back.addColorStop(1, `color-mix(in srgb, ${k.back} 70%, ${t.base})`);
    g.fillStyle = back;
    rounded(g, 4 * u, 9 * u, 92 * u, h - 13 * u, 5 * u);
    g.fill();
    const sheet = (x: number, y: number, ww: number, hh: number, rot: number, draw: (hh: number) => void) => {
      g.save();
      g.translate(x * u, y * u);
      g.rotate(rot);
      g.save();
      g.shadowColor = "rgba(50,20,32,0.36)";
      g.shadowBlur = 1.8 * u;
      g.shadowOffsetY = 0.5 * u;
      g.fillStyle = "#FFFDFC";
      g.fillRect(0, 0, ww * u, hh * u);
      g.restore();
      g.beginPath();
      g.rect(0, 0, ww * u, hh * u);
      g.clip();
      draw(hh);
      g.restore();
    };
    sheet(56, 3.5, 34, 60, 0.09, () => {
      polka(g, { x: 0, y: 0, w: 40 * u, h: 70 * u }, 5.4 * u, 0.6 * u, "#2A2427");
    });
    sheet(33, 1.5, 37, 62, -0.02, () => {
      g.fillStyle = `${t.deep}66`;
      for (let y = 9; y < 60; y += 4.4) g.fillRect(3 * u, y * u, 31 * u, 0.22 * u);
      g.fillStyle = "#2A2225";
      line(g, "love,", 13 * u, 8.4 * u, 22 * u, 9 * u, SCRIPT);
    });
    sheet(9, 6.4, 34, 60, -0.09, () => {
      g.fillStyle = paperOf(t, 70);
      g.fillRect(0, 0, 40 * u, 70 * u);
      if (art.bow) g.drawImage(art.bow, 7 * u, 3 * u, 20 * u, (20 * u * art.bow.naturalHeight) / art.bow.naturalWidth);
    });
    g = main;
    g.save();
    g.shadowColor = "rgba(60,24,38,0.26)";
    g.shadowBlur = 1.6 * u;
    g.shadowOffsetY = 0.6 * u;
    g.drawImage(c, 0, 0);
    g.restore();
    const front = (o = 0) => {
      const [x, y, W, H, r] = [1.4 * u + o, 25 * u + o, 97.2 * u - o * 2, h - 26.4 * u - o * 2, 5.5 * u];
      const notch = 10 * u;
      g.beginPath();
      g.moveTo(x + r, y);
      g.lineTo(w / 2 - notch - 2 * u, y);
      g.quadraticCurveTo(w / 2 - notch, y, w / 2 - notch + 0.6 * u, y + 2 * u);
      g.bezierCurveTo(w / 2 - 7 * u, y + 9 * u, w / 2 + 7 * u, y + 9 * u, w / 2 + notch - 0.6 * u, y + 2 * u);
      g.quadraticCurveTo(w / 2 + notch, y, w / 2 + notch + 2 * u, y);
      g.lineTo(x + W - r, y);
      g.quadraticCurveTo(x + W, y, x + W, y + r);
      g.lineTo(x + W - 1.4 * u, y + H - r);
      g.quadraticCurveTo(x + W - 1.6 * u, y + H, x + W - 1.6 * u - r, y + H);
      g.lineTo(x + 1.6 * u + r, y + H);
      g.quadraticCurveTo(x + 1.6 * u, y + H, x + 1.4 * u, y + H - r);
      g.lineTo(x, y + r);
      g.quadraticCurveTo(x, y, x + r, y);
      g.closePath();
    };
    // 뒤가 뿌옇게 비침: 작게 줄였다 늘려서 흐림 (사파리에서도 같게)
    const [s, q] = makeCanvas(Math.max(8, w / (4 * u)), Math.max(8, h / (4 * u)));
    q.imageSmoothingQuality = "high";
    q.drawImage(c, 0, 0, s.width, s.height);
    g.save();
    g.shadowColor = "rgba(60,24,38,0.32)";
    g.shadowBlur = 2 * u;
    g.shadowOffsetY = 0.7 * u;
    g.fillStyle = k.back;
    front();
    g.fill();
    g.restore();
    g.save();
    front();
    g.clip();
    g.imageSmoothingQuality = "high";
    g.drawImage(s, 0, 0, w, h);
    g.fillStyle = k.glass;
    g.fillRect(0, 0, w, h);
    const shine = g.createLinearGradient(0, 25 * u, w * 0.8, h);
    for (const [at, col] of [[0, "rgba(255,255,255,0.62)"], [0.24, "rgba(255,255,255,0.12)"], [0.5, "rgba(255,255,255,0)"], [0.62, "rgba(255,255,255,0.2)"], [0.7, "rgba(255,255,255,0)"]] as const) shine.addColorStop(at, col);
    g.fillStyle = shine;
    g.fillRect(0, 0, w, h);
    g.shadowColor = isDark(t) ? "rgba(0,0,0,0.7)" : `color-mix(in srgb, ${t.deep} 80%, transparent)`;
    g.shadowBlur = 5 * u;
    g.strokeStyle = "rgba(90,40,56,0.12)";
    g.lineWidth = 1.4 * u;
    front();
    g.stroke();
    g.restore();
    g.strokeStyle = k.edge;
    g.lineWidth = 0.5 * u;
    front(0.4 * u);
    g.stroke();
    g.fillStyle = t.ink;
    const both = !!m.title && !!m.text.trim();
    if (m.title) line(g, m.title, 9 * u, h - (both ? 21 : 9) * u, 82 * u, 17 * u, penOf(m.title));
    paragraph(g, m.text, { x: 9.4 * u, y: h - (both ? 18.6 : 26) * u, w: 80 * u, h: (both ? 13 : 20) * u }, 5 * u, { font: SERIF, align: "left", lead: 1.35 });
  },

  ...OBJECTS,

  pass(g, m, w, h, t) {
    const u = w / 100;
    ticketPaper(g, w, h, t.base, t.ink, "PAIRY", "Admit two");
    g.save();
    g.translate(TICKET_TEXT * u, 0);
    g.fillStyle = t.ink;
    const both = !!m.title && !!m.text.trim();
    if (m.title) line(g, m.title, 6 * u, (both ? 19 : 26) * u, 68 * u, 17 * u, penOf(m.title));
    paragraph(g, m.text, { x: 6.4 * u, y: (both ? 22 : 5) * u, w: 68 * u, h: h - (both ? 26 : 10) * u }, 4.8 * u, { font: SERIF, align: "left", lead: 1.45 });
    g.restore();
  },

  // 달력: 한 달. 적은 날에 펜으로 동그라미, 아래에 그날 메모
  calendar(g, m, w, h, t) {
    const u = w / 100;
    const { y, mo } = readMonth(m.title);
    const marks = dayNotes(m.text);
    g.fillStyle = paperOf(t, 62);
    g.fillRect(0, 0, w, h);
    crinkle(g, w, h, 61, t === MEMO_TINTS.black ? 0.16 : 0.42);
    paperLight(g, w, h, 33, 0.8);
    g.fillStyle = t.ink;
    line(g, MONTHS[mo - 1], 6 * u, 23 * u, 74 * u, 23 * u, SCRIPT);
    line(g, String(y), 93 * u, 9.4 * u, 20 * u, 6 * u, EDIT, 400, "right");
    g.fillRect(7 * u, 33 * u, 86 * u, 0.55 * u);
    const col = (i: number) => (7 + (86 / 7) * (i + 0.5)) * u;
    ["일", "월", "화", "수", "목", "금", "토"].forEach((d, i) => line(g, d, col(i), 40 * u, 10 * u, 3.5 * u, SANS, i ? 500 : 700, "center"));
    const first = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay();
    const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const lines = Math.ceil((first + last) / 7);
    const notes = marks.filter((k) => k.day <= last && k.note).slice(0, 3);
    const foot = notes.length ? notes.length * 6 + 5 : 2;
    const step = (h / u - 45 - foot) / lines;
    for (let d = 1; d <= last; d++) {
      const i = first + d - 1;
      const [x, base] = [col(i % 7), (45 + step * (Math.floor(i / 7) + 0.62)) * u];
      if (marks.some((k) => k.day === d)) penCircle(g, x, base - 2.1 * u, 5 * u, t.deep, 0.55 * u, d);
      g.fillStyle = t.ink;
      line(g, String(d), x, base, 10 * u, 6.4 * u, EDIT, 400, "center");
    }
    notes.forEach((k, i) => {
      const base = h - (5 + (notes.length - 1 - i) * 6) * u;
      g.fillStyle = t.ink;
      line(g, String(k.day), 8 * u, base, 8 * u, 5.4 * u, EDIT);
      line(g, k.note, 17 * u, base, 75 * u, 5.8 * u, HAND);
    });
  },

  // 멤버 카드: 타자기로 친 출입증. 왼쪽 빈칸에 사진을 올려 붙이고, 집게 자리에 크롬 별
  member(g, m, w, h, t, art) {
    const u = w / 100;
    const ink = isDark(t) ? "#F4EEED" : "#231D20";
    g.fillStyle = paperOf(t, 46);
    rounded(g, 0, 0, w, h, 2.2 * u);
    g.fill();
    crinkle(g, w, h, 17, isDark(t) ? 0.2 : 0.5);
    grain(g, w, h, 0.08);
    g.save();
    g.globalCompositeOperation = "destination-out";
    rounded(g, 62 * u, 3.4 * u, 13 * u, 3 * u, 1.5 * u);
    g.fill();
    g.restore();
    g.fillStyle = isDark(t) ? "#3B3538" : "#FFFFFF";
    g.fillRect(6 * u, 7 * u, 34 * u, h - 14 * u);
    g.strokeStyle = ink;
    g.lineWidth = 0.28 * u;
    g.strokeRect(6 * u, 7 * u, 34 * u, h - 14 * u);
    g.fillStyle = `color-mix(in srgb, ${ink} 45%, transparent)`;
    line(g, "photo here", 23 * u, h / 2 + 1 * u, 30 * u, 3.4 * u, TYPE, 400, "center");
    g.fillStyle = ink;
    const title = m.title || "Member";
    line(g, title, 45 * u, 26 * u, 50 * u, (penOf(title) === HAND ? 13 : 21) * u, penOf(title) === HAND ? EDIT : FANCY);
    g.font = `400 ${4.6 * u}px ${TYPE}`;
    const rows = m.text.trim() ? wrap(g, m.text.trim(), 46 * u) : ["name", "since 2026"];
    const step = Math.min(7 * u, (22 * u) / rows.length);
    rows.forEach((r, i) => line(g, r, 46 * u, 36 * u + i * step, 48 * u, Math.min(4.6 * u, step * 0.7), penOf(r) === HAND ? EDIT : TYPE));
    put(g, art.charm, 88 * u, 47 * u, 17 * u, 12);
  },
};

/** 메모 한 장. 그림과 글꼴을 다 받은 다음 그림 */
export async function memoCanvas(m: Memo, w: number) {
  const [names, imgs] = [Object.keys(ART), m.style in REAL ? [] : await Promise.all(Object.values(ART).map(image))];
  await loadFonts();
  const all = `${m.title}${m.text}가`;
  await Promise.all([`400 40px ${HAND}`, `700 40px ${SERIF}`, `700 40px "Gaegu"`].map((f) => document.fonts.load(f, `${all}0123456789`).catch(() => {})));
  const [c, g] = makeCanvas(w, w / MEMOS[m.style].aspect);
  const real = await realProp(m);
  if (real) real(g, c.width, c.height);
  else DRAW[m.style]?.(g, m, c.width, c.height, MEMO_TINTS[m.tint], Object.fromEntries(names.map((n, i) => [n, imgs[i]])));
  return c;
}
