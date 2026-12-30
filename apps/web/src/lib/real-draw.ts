"use client";

// 실사 소품: 우리가 3D 로 만들어 구운 그림(public/props) 에 색과 글을 입힘 (u = 가로의 1/100)
//   {이름}.webp = 그림 전체, {이름}-t.webp = 색이 바뀌는 부분만. 색은 곱해서 입히므로 주름과 광택이 그대로 남음
//   그림을 다시 굽는 방법은 docs/props-3d/README.md

import { loadImage, makeCanvas } from "@/lib/image";
import { MEMO_TINTS, checkRows, type Memo, type MemoId, type MemoTint } from "./memo";
import { EDIT, FANCY, HAND, PIXEL, SCRIPT, TYPE, crinkle, grain, line, paragraph, penOf, rounded, seeded, type G } from "./memo-draw";

type Tint = (typeof MEMO_TINTS)[Memo["tint"]];
type Sprites = Record<string, HTMLCanvasElement>;
type Draw = (g: G, m: Memo, w: number, h: number, t: Tint, s: Sprites) => void;

/** 천과 플라스틱에 입히는 색. 종이색보다 조금 진함 */
const DYE: Record<MemoTint, string> = { pink: "#FBDCE4", lilac: "#E3D7F0", cream: "#F6EAD2", mint: "#D2E8DB", blue: "#CBDFF3", white: "#FFFDFC", black: "#2B2628" };
/** 이름마다 색이 바뀌는 부분이 있는지 */
const PROPS = { cockade: 1, rosette: 1, bowbadge: 1, lacebadge: 1, award: 1, calc: 1, player: 1, basket: 1, track: 1, knob: 0, key: 1, gem0: 0, gem1: 0, gem2: 0, bowsoft: 1 } as const;
type Prop = keyof typeof PROPS;

const images = new Map<string, Promise<HTMLImageElement | null>>();
const image = (src: string) => {
  if (!images.has(src)) images.set(src, loadImage(src).catch(() => (images.delete(src), null)));
  return images.get(src)!;
};
const copy = (img: CanvasImageSource, w: number, h: number) => {
  const [c, g] = makeCanvas(w, h);
  g.drawImage(img, 0, 0, w, h);
  return [c, g] as const;
};
/** 색 하나를 곱함. 투명한 곳은 그대로 */
function dyed(img: HTMLImageElement | HTMLCanvasElement, w: number, h: number, color: string, shine: boolean) {
  const [c, g] = copy(img, w, h);
  g.globalCompositeOperation = "multiply";
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  if (shine) {
    // 어두운 색은 밝은 결만 뽑아 다시 얹음
    const [b, k] = copy(img, w, h);
    k.globalCompositeOperation = "multiply";
    for (let i = 0; i < 3; i++) k.drawImage(copy(b, w, h)[0], 0, 0);
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.26;
    g.drawImage(b, 0, 0);
    g.globalAlpha = 1;
  }
  g.globalCompositeOperation = "destination-in";
  g.drawImage(img, 0, 0, w, h);
  return c;
}
async function sprite(name: Prop, color: string, shine: boolean) {
  const [all, part] = await Promise.all([image(`/props/${name}.webp`), PROPS[name] ? image(`/props/${name}-t.webp`) : null]);
  if (!all) return makeCanvas(1, 1)[0];
  const [w, h] = [all.naturalWidth, all.naturalHeight];
  const [c, g] = copy(all, w, h);
  if (part) g.drawImage(dyed(part, w, h, color, shine), 0, 0);
  return c;
}

// ---------- 큐빅으로 쓴 글씨 ----------
/** 글씨를 한 줄 뼈대로 깎음 (Zhang–Suen) */
function thin(a: Uint8Array, w: number, h: number) {
  const gone: number[] = [];
  for (let more = true, round = 0; more && round < 60; round++) {
    more = false;
    for (const odd of [0, 1]) {
      gone.length = 0;
      for (let y = 1; y < h - 1; y++)
        for (let i = y * w + 1; i < y * w + w - 1; i++) {
          if (!a[i]) continue;
          const [n, ne, e, se, s, sw, ww, nw] = [a[i - w], a[i - w + 1], a[i + 1], a[i + w + 1], a[i + w], a[i + w - 1], a[i - 1], a[i - w - 1]];
          const sum = n + ne + e + se + s + sw + ww + nw;
          if (sum < 2 || sum > 6) continue;
          const turns = +(!n && !!ne) + +(!ne && !!e) + +(!e && !!se) + +(!se && !!s) + +(!s && !!sw) + +(!sw && !!ww) + +(!ww && !!nw) + +(!nw && !!n);
          if (turns !== 1) continue;
          if (odd ? n * e * ww || n * s * ww : n * e * s || e * s * ww) continue;
          gone.push(i);
        }
      for (const i of gone) a[i] = 0;
      if (gone.length) more = true;
    }
  }
}
/** 뼈대를 따라 같은 간격으로 알이 놓일 자리 */
function studs(a: Uint8Array, w: number, h: number, gap: number) {
  const out: [number, number][] = [];
  const cell = new Map<number, [number, number][]>();
  const key = (x: number, y: number) => Math.floor(y / gap) * 10000 + Math.floor(x / gap);
  const free = (x: number, y: number) => {
    for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) for (const [p, q] of cell.get(key(x + dx * gap, y + dy * gap)) ?? []) if (Math.hypot(p - x, q - y) < gap * 0.97) return false;
    return true;
  };
  const seen = new Uint8Array(w * h);
  const near = (i: number) => [i + 1, i - 1, i + w, i - w, i + w + 1, i - w - 1, i + w - 1, i - w + 1].filter((j) => a[j] && !seen[j]);
  const walk = (from: number) => {
    const stack = [from];
    while (stack.length) {
      const i = stack.pop()!;
      if (seen[i]) continue;
      seen[i] = 1;
      const [x, y] = [i % w, Math.floor(i / w)];
      if (free(x, y)) {
        out.push([x, y]);
        const k = key(x, y);
        cell.set(k, [...(cell.get(k) ?? []), [x, y]]);
      }
      stack.push(...near(i));
    }
  };
  // 획 끝에서 먼저 출발하고, 고리만 남은 곳은 아무 데서나
  for (const ends of [true, false]) for (let i = w; i < w * h - w; i++) if (a[i] && !seen[i] && (!ends || near(i).length === 1)) walk(i);
  return out;
}
/** 장식 필기체는 숫자와 부호가 잘 안 읽혀서, 섞여 있으면 단정한 필기체로 */
const flourish = (s: string) => (/[\d'’&#%]/.test(s) ? SCRIPT : FANCY);
/** 한 줄로 쓴 글은 칸에 가장 크게 들어가는 줄 수로 나눔. 엔터를 친 글은 그대로 */
function rowsOf(text: string, ratio: number) {
  const given = text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 3);
  if (given.length !== 1) return given;
  const words = given[0].split(/\s+/);
  const wide = (l: string) => [...l].reduce((n, c) => n + (/[ㄱ-힣]/.test(c) ? 0.8 : 0.45), 0);
  let best = given;
  let size = 0;
  const tryRows = (rows: string[]) => {
    const px = Math.min(ratio / Math.max(...rows.map(wide)), 0.9 / rows.length);
    if (px > size * 1.08) [best, size] = [rows, px];
  };
  tryRows(given);
  for (let i = 1; i < words.length; i++) {
    tryRows([words.slice(0, i).join(" "), words.slice(i).join(" ")]);
    for (let j = i + 1; j < words.length; j++) tryRows([words.slice(0, i).join(" "), words.slice(i, j).join(" "), words.slice(j).join(" ")]);
  }
  return best;
}
/** 큐빅을 박아 쓴 글. 칸 안에 들어가게 줄임 */
export function rhinestones(g: G, text: string, b: { x: number; y: number; w: number; h: number }, s: Sprites, { size = 1, color = "" } = {}) {
  const lines = rowsOf(text, b.w / b.h);
  if (!lines.length) return;
  const W = 520;
  const H = Math.max(40, Math.round((W * b.h) / b.w));
  const [, k] = makeCanvas(W, H);
  const face = penOf(text) === HAND ? HAND : flourish(text);
  let px = (H / lines.length) * (face === HAND ? 0.92 : 0.86);
  k.font = `400 ${px}px ${face}`;
  const box = lines.map((l) => k.measureText(l));
  const wide = Math.max(...box.map((x) => x.actualBoundingBoxLeft + x.actualBoundingBoxRight));
  const tall = Math.max(...box.map((x) => x.actualBoundingBoxAscent + x.actualBoundingBoxDescent)) * (lines.length + (lines.length - 1) * 0.02);
  px *= Math.min((W - 24) / wide, (H - 20) / tall);
  k.font = `400 ${px}px ${face}`;
  const m = lines.map((l) => k.measureText(l));
  const up = Math.max(...m.map((x) => x.actualBoundingBoxAscent));
  const step = Math.max(...m.map((x) => x.actualBoundingBoxAscent + x.actualBoundingBoxDescent)) * 1.02;
  const top = (H - step * lines.length) / 2 + up;
  lines.forEach((l, i) => k.fillText(l, (W - m[i].actualBoundingBoxLeft - m[i].actualBoundingBoxRight) / 2 + m[i].actualBoundingBoxLeft, top + i * step));
  const d = k.getImageData(0, 0, W, H).data;
  const a = new Uint8Array(W * H);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 70 ? 1 : 0;
  thin(a, W, H);
  const gap = Math.max(5.4, Math.min(11, px * (face === HAND ? 0.062 : 0.052))) * size;
  const z = b.w / W;
  const r = seeded(31);
  const gems = [s.gem0, s.gem1, s.gem2].map((c) => (color ? dyed(c, c.width, c.height, color, false) : c));
  const out = gap * z;
  g.save();
  for (const [x, y] of studs(a, W, H, gap)) {
    const [cx, cy] = [b.x + x * z, b.y + y * z];
    g.fillStyle = "rgba(38,18,28,0.3)";
    g.beginPath();
    g.arc(cx + out * 0.05, cy + out * 0.13, out * 0.5, 0, 7);
    g.fill();
    g.save();
    g.translate(cx, cy);
    g.rotate(r() * 6.3);
    g.drawImage(gems[Math.floor(r() * 3)], -out * 0.52, -out * 0.52, out * 1.04, out * 1.04);
    g.restore();
    if (r() < 0.07) twinkle(g, cx - out * 0.14, cy - out * 0.14, out * (0.7 + r() * 0.7));
  }
  g.restore();
}
/** 사진에 찍힌 것 같은 가는 빛 */
function twinkle(g: G, x: number, y: number, r: number) {
  g.save();
  g.translate(x, y);
  const f = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.6);
  f.addColorStop(0, "rgba(255,255,255,0.95)");
  f.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = f;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.fillStyle = "#FFFFFF";
  for (const a of [0, Math.PI / 2]) {
    g.rotate(a);
    g.beginPath();
    g.moveTo(-r, 0);
    g.quadraticCurveTo(0, 0, 0, -r * 0.07);
    g.quadraticCurveTo(0, 0, r, 0);
    g.quadraticCurveTo(0, 0, 0, r * 0.07);
    g.quadraticCurveTo(0, 0, -r, 0);
    g.fill();
  }
  g.restore();
}

// ---------- 크롬 글씨 ----------
/** 글씨 안쪽에서 가장자리까지의 거리 (두 번 훑는 근사) */
function depth(d: Uint8ClampedArray, w: number, h: number) {
  const f = new Float32Array(w * h);
  for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3] > 127 ? 1e4 : 0;
  const q = Math.SQRT2;
  for (let y = 1; y < h - 1; y++) for (let i = y * w + 1; i < y * w + w - 1; i++) if (f[i]) f[i] = Math.min(f[i], f[i - 1] + 1, f[i - w] + 1, f[i - w - 1] + q, f[i - w + 1] + q);
  for (let y = h - 2; y > 0; y--) for (let i = y * w + w - 2; i > y * w; i--) if (f[i]) f[i] = Math.min(f[i], f[i + 1] + 1, f[i + w] + 1, f[i + w + 1] + q, f[i + w - 1] + q);
  return f;
}
function soften(f: Float32Array, w: number, h: number, r: number) {
  const o = new Float32Array(f.length);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) {
      let s = 0;
      for (let x = -r; x < w; x++) {
        s += (x + r < w ? f[y * w + x + r] : 0) - (x - r - 1 >= 0 ? f[y * w + x - r - 1] : 0);
        if (x >= 0) o[y * w + x] = s / (2 * r + 1);
      }
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -r; y < h; y++) {
        s += (y + r < h ? o[(y + r) * w + x] : 0) - (y - r - 1 >= 0 ? o[(y - r - 1) * w + x] : 0);
        if (y >= 0) f[y * w + x] = s / (2 * r + 1);
      }
    }
  }
}
/** 방 안이 비친 크롬: 기울기마다 밝기 */
const ROOM = [[0, 0.3], [0.16, 0.62], [0.3, 1], [0.4, 0.96], [0.47, 0.34], [0.52, 0.2], [0.58, 0.66], [0.72, 1], [0.86, 0.78], [1, 0.5]] as const;
const shade = (v: number) => {
  const i = Math.max(1, ROOM.findIndex(([at]) => at >= v));
  const [[a, p], [b, q]] = [ROOM[i - 1], ROOM[i]];
  return p + ((q - p) * (v - a)) / (b - a);
};
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function chromeText(g: G, text: string, w: number, h: number, color: string) {
  const lines = rowsOf(text, w / h);
  const [c, k] = makeCanvas(w, h);
  const face = penOf(text) === HAND ? HAND : flourish(text);
  let px = (h / lines.length) * 0.9;
  k.font = `400 ${px}px ${face}`;
  const size = () => lines.map((l) => k.measureText(l)).map((x) => [x.actualBoundingBoxLeft, x.actualBoundingBoxRight, x.actualBoundingBoxAscent, x.actualBoundingBoxDescent]);
  let b = size();
  const pack = 0.86; // 줄이 살짝 겹치게
  px *= Math.min((w * 0.9) / Math.max(...b.map((x) => x[0] + x[1])), (h * 0.86) / (Math.max(...b.map((x) => x[2] + x[3])) * (1 + (lines.length - 1) * pack)));
  k.font = `400 ${px}px ${face}`;
  b = size();
  const tall = Math.max(...b.map((x) => x[2] + x[3]));
  const up = Math.max(...b.map((x) => x[2]));
  const y0 = (h - tall * (1 + (lines.length - 1) * pack)) / 2 + up;
  const fat = px * (face === HAND ? 0.034 : 0.03);
  k.lineJoin = k.lineCap = "round";
  const write = (to: G, extra: number) => {
    to.font = k.font;
    to.lineJoin = to.lineCap = "round";
    lines.forEach((l, i) => {
      const x = (w - b[i][0] - b[i][1]) / 2 + b[i][0] + (lines.length > 1 ? (i % 2 ? 0.03 : -0.03) * w : 0);
      to.lineWidth = fat + extra;
      to.strokeText(l, x, y0 + i * tall * pack);
      to.fillText(l, x, y0 + i * tall * pack);
    });
  };
  write(k, 0);
  const d = k.getImageData(0, 0, w, h);
  const f = depth(d.data, w, h);
  const R = px * 0.04;
  for (let i = 0; i < f.length; i++) f[i] = f[i] ? R * Math.sqrt(1 - (1 - Math.min(1, f[i] / R)) ** 2) : 0;
  soften(f, w, h, Math.max(1, Math.round(px * 0.0095)));
  const [cr, cg, cb] = rgb(color);
  for (let y = 1; y < h - 1; y++)
    for (let i = y * w + 1; i < y * w + w - 1; i++) {
      if (!d.data[i * 4 + 3]) continue;
      const [nx, ny] = [f[i - 1] - f[i + 1], f[i - w] - f[i + w]];
      const n = Math.hypot(nx, ny, 0.8);
      const flow = Math.sin((i - y * w) / (px * 0.31) + y / (px * 0.23)) * 0.05;
      const v = shade(Math.min(1, Math.max(0, 0.5 - (ny / n) * 0.52 + (nx / n) * 0.16 + flow)));
      // 어두운 곳에 색이 고임
      const tint = (1 - v) * 0.75 + 0.1;
      const lit = 255 * (0.16 + v * 0.86);
      d.data[i * 4] = lit * (1 - tint) + lit * tint * (cr / 215);
      d.data[i * 4 + 1] = lit * (1 - tint) + lit * tint * (cg / 215);
      d.data[i * 4 + 2] = lit * (1 - tint) + lit * tint * (cb / 215);
    }
  k.putImageData(d, 0, 0);
  // 바깥 테 두 겹
  g.save();
  g.shadowColor = "rgba(50,20,34,0.4)";
  g.shadowBlur = px * 0.03;
  g.shadowOffsetY = px * 0.012;
  g.fillStyle = g.strokeStyle = `color-mix(in srgb, ${color} 62%, #5A3140)`;
  write(g, px * 0.03);
  g.restore();
  g.fillStyle = g.strokeStyle = `color-mix(in srgb, ${color} 60%, #FFFFFF)`;
  write(g, px * 0.018);
  g.drawImage(c, 0, 0);
  // 빛은 밝은 획 위 몇 군데만
  const r = seeded(text.length * 7 + 3);
  for (let i = 0, n = 0; i < 900 && n < 5; i++) {
    const at = Math.floor(r() * f.length);
    if (f[at] < R * 0.8 || d.data[at * 4 + 1] < 236) continue;
    twinkle(g, at % w, Math.floor(at / w), px * (0.05 + r() * 0.07));
    n++;
  }
}

// ---------- 도구 ----------
const all = (g: G, c: HTMLCanvasElement, w: number, h: number) => g.drawImage(c, 0, 0, w, h);
const dark = (t: Tint) => t === MEMO_TINTS.black;
/** 배지 단추 위 글. 볼록한 면의 빛이 글씨 위로 지나감 */
function onButton(g: G, m: Memo, x: number, y: number, r: number) {
  g.save();
  g.fillStyle = "#2A2023";
  const [title, text] = [m.title.trim(), m.text.trim()];
  const face = (s: string) => (penOf(s) === HAND ? EDIT : flourish(s));
  if (title && !text) {
    const words = title.split(/\s+/);
    const two = words.length > 1 && title.length > 6;
    const half = Math.ceil(words.length / 2);
    const rows = two ? [words.slice(0, half).join(" "), words.slice(half).join(" ")] : [title];
    const px = r * (face(title) !== EDIT ? (two ? 0.78 : 0.95) : two ? 0.5 : 0.62);
    rows.forEach((s, i) => line(g, s, x + (two ? (i ? 0.12 : -0.12) * r : 0), y + (two ? (i ? 0.52 : -0.12) * r : 0.24 * r), r * 1.66, px, face(title), 400, "center"));
  } else if (title || text) {
    if (title) line(g, title, x, y - r * 0.02, r * 1.66, r * (face(title) !== EDIT ? 0.8 : 0.5), face(title), 400, "center");
    paragraph(g, text, { x: x - r * 0.72, y: y + (title ? r * 0.14 : -r * 0.62), w: r * 1.44, h: title ? r * 0.56 : r * 1.24 }, r * (title ? 0.27 : 0.42), { font: title ? TYPE : face(text), lead: 1.15 });
  }
  g.restore();
}
/** 올이 보이는 리넨 */
function linen(g: G, w: number, h: number, u: number) {
  const r = seeded(23);
  g.save();
  g.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 2; i++)
    for (let p = 0; p < (i ? h : w); p += 0.55 * u) {
      const v = r();
      g.fillStyle = v < 0.5 ? `rgba(255,255,255,${0.05 + v * 0.22})` : `rgba(40,20,34,${(v - 0.5) * 0.2})`;
      if (i) g.fillRect(0, p, w, 0.3 * u);
      else g.fillRect(p, 0, 0.3 * u, h);
    }
  g.restore();
  grain(g, w, h, 0.1);
}
/** 레이스 띠를 한 색으로. 길이만큼 되풀이 */
function laceBand(img: HTMLImageElement | null, wide: number, long: number, color: string) {
  const [c, g] = makeCanvas(wide, long);
  if (!img) return c;
  const each = (wide * img.naturalHeight) / img.naturalWidth;
  g.imageSmoothingQuality = "high";
  for (let y = 0; y < long; y += each) g.drawImage(img, 0, y, wide, each);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, wide, long);
  return c;
}
const HEART = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
function pixelHeart(g: G, x: number, y: number, s: number) {
  const p = s / 7;
  HEART.forEach((row, j) => [...row].forEach((on, i) => on === "1" && (HEART[j - 1]?.[i] !== "1" || HEART[j + 1]?.[i] !== "1" || row[i - 1] !== "1" || row[i + 1] !== "1") && g.fillRect(x + (i - 3.5) * p, y + (j - 3) * p, p * 1.02, p * 1.02)));
}

type Real = { need: Prop[]; lace?: string; draw: Draw };
let lace: HTMLImageElement | null = null;
export const REAL: Partial<Record<MemoId, Real>> = {
  cockade: { need: ["cockade"], draw(g, m, w, h, _t, s) { all(g, s.cockade, w, h); onButton(g, m, 0.5 * w, 0.49 * w, 0.155 * w); } },
  rosette: { need: ["rosette"], draw(g, m, w, h, _t, s) { all(g, s.rosette, w, h); onButton(g, m, 0.5 * w, 0.5 * w, 0.165 * w); } },
  bowbadge: { need: ["bowbadge"], draw(g, m, w, h, _t, s) { all(g, s.bowbadge, w, h); onButton(g, m, 0.54 * w, 0.565 * w, 0.125 * w); } },
  lacebadge: { need: ["lacebadge"], draw(g, m, w, h, _t, s) { all(g, s.lacebadge, w, h); onButton(g, m, 0.5 * w, 0.707 * w, 0.165 * w); } },
  // 상장: 제목은 넓은 띠에 세로로, 내용은 단추에
  award: {
    need: ["award"],
    draw(g, m, w, h, _t, s) {
      const u = w / 100;
      all(g, s.award, w, h);
      onButton(g, { ...m, title: "" }, 50 * u, 47.6 * u, 16.5 * u);
      const word = m.title || "Best of 2026";
      g.save();
      g.translate((penOf(word) === HAND ? 55 : 56) * u, 154 * u);
      g.rotate(-Math.PI / 2);
      g.fillStyle = "#2A2023";
      line(g, word, 0, 0, 116 * u, (penOf(word) === HAND ? 17 : 25) * u, penOf(word) === HAND ? EDIT : flourish(word), 400, "center");
      g.restore();
    },
  },

  // 계산기: 화면에 한마디. 단추 글자는 찍어 낸 것처럼
  calculator: {
    need: ["calc"],
    draw(g, m, w, h, t, s) {
      const u = w / 100;
      all(g, s.calc, w, h);
      const text = [m.title, ...m.text.split("\n")].map((l) => l.trim()).filter(Boolean).slice(0, 2);
      const words = text.length ? text : ["me + bed", "= happy"];
      for (const [d, c] of [[0.5, "rgba(50,60,46,0.22)"], [0, "#23281F"]] as const) {
        g.fillStyle = c;
        words.forEach((l, i) => line(g, l, (83.5 + d) * u, (words.length > 1 ? 23 + i * 11 : 29) * u + d * u, 68 * u, (words.length > 1 ? 9.6 : 14) * u, PIXEL, 400, "right"));
      }
      const xs = [19.7, 39.9, 60.1, 80.3];
      const ys = [62.5, 79, 95.5, 112, 128.5];
      ["AC", "♥", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "=", "0", "00", "."].forEach((k, i) => {
        const [x, y] = [xs[i % 4], ys[Math.floor(i / 4)] + (k === "=" ? 8.2 : 0)];
        g.fillStyle = k === "=" ? "#F6EFEF" : dark(t) && (i < 4 || i % 4 === 3) ? "#EFE6E8" : "#6A5C61";
        if (k === "♥") pixelHeart(g, x * u, y * u, 5.6 * u);
        else line(g, k, x * u, (y + 2.4) * u, 12 * u, 6.8 * u, PIXEL, 400, "center");
      });
    },
  },

  // MP3: 화면은 모두 픽셀. 곡, 가수, 진행 막대
  player: {
    need: ["player"],
    draw(g, m, w, h, t, s) {
      const u = w / 100;
      all(g, s.player, w, h);
      const b = { x: 13.6, y: 33.4, w: 42.6 };
      g.fillStyle = "#231D20";
      const px = (n: number) => n * u;
      line(g, "TRACK 22", px(b.x), px(35.6), px(22), px(2.7), PIXEL);
      // 배터리
      g.lineWidth = px(0.34);
      g.strokeStyle = "#231D20";
      g.strokeRect(px(b.x + b.w - 4.8), px(33.5), px(4), px(2.1));
      g.fillRect(px(b.x + b.w - 0.7), px(34.05), px(0.5), px(1));
      for (let i = 0; i < 3; i++) g.fillRect(px(b.x + b.w - 4.4 + i * 1.15), px(33.9), px(0.85), px(1.3));
      line(g, m.title || "First Snow", px(b.x), px(44.6), px(b.w), px(8), PIXEL);
      line(g, m.text.trim().split("\n")[0] || "pairy", px(b.x), px(49.4), px(b.w), px(3.6), PIXEL);
      const on = dark(t) ? "#D93D73" : `color-mix(in srgb, ${t.deep} 55%, #D93D73)`;
      for (let i = 0; i < 24; i++) {
        g.fillStyle = i < 10 ? on : "rgba(35,29,32,0.18)";
        g.fillRect(px(b.x + i * 1.42), px(52.4), px(1.05), px(1.3));
      }
      g.fillStyle = "#231D20";
      line(g, "1:22", px(b.x + b.w), px(53.9), px(7), px(2.7), PIXEL, 400, "right");
      // 유리에 비친 창
      g.fillStyle = "rgba(255,255,255,0.2)";
      g.beginPath();
      for (const [x, y] of [[41, 30.4], [50, 30.4], [38.6, 58], [29.6, 58]]) g.lineTo(px(x), px(y));
      g.fill();
    },
  },
  basket: { need: ["basket"], draw(g, _m, w, h, _t, s) { all(g, s.basket, w, h); } },

  // 스위치: 크롬 테를 두른 홈에 글씨를 새기고 손잡이를 밀어 둠
  switches: {
    need: ["track", "knob"],
    draw(g, m, w, h, t, s) {
      const u = w / 100;
      const rows = checkRows(m.text).slice(0, 5);
      const list = rows.length ? rows : [{ done: false, text: "overthinking" }, { done: true, text: "good mood" }];
      const high = Math.min(33 * u, (h - 2 * u) / list.length);
      const wide = Math.min(94 * u, (high * 10) / 3.5);
      const [grey, gg] = copy(s.track, s.track.width, s.track.height);
      gg.globalCompositeOperation = "source-atop";
      gg.fillStyle = "rgba(232,229,229,0.86)";
      rounded(gg, grey.width * 0.058, grey.height * 0.135, grey.width * 0.884, grey.height * 0.73, grey.height * 0.36);
      gg.globalCompositeOperation = "color";
      gg.fillStyle = "#DDDADA";
      gg.fill();
      list.forEach((r, i) => {
        const on = r.done || /\bon$/i.test(r.text);
        const y = (h - high * list.length) / 2 + i * high;
        const x = (w - wide) / 2;
        const v = wide / 100;
        g.drawImage(on ? s.track : grey, x, y, wide, wide * 0.35);
        const label = `${r.text.replace(/\s+(on|off)$/i, "")} ${on ? "on" : "off"}`;
        const cy = y + 17.5 * v;
        const face = penOf(label) === HAND ? EDIT : TYPE;
        const px = (face === TYPE ? 9 : 9.6) * v;
        for (const [d, c] of [[0.35, on && dark(t) ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.62)"], [0, on ? (dark(t) ? "#FBF3F2" : t.ink) : "#7B7376"]] as const) {
          g.fillStyle = c;
          line(g, label, x + (on ? 40.5 : 59.5) * v, cy + px * 0.33 + d * v, 57 * v, px, face, 400, "center");
        }
        const k = 25.5 * v;
        g.save();
        g.shadowColor = "rgba(40,16,28,0.5)";
        g.shadowBlur = 2.2 * v;
        g.shadowOffsetY = 1.1 * v;
        g.drawImage(s.knob, x + (on ? 82.4 : 17.6) * v - k / 2, cy - k / 2, k, k);
        g.restore();
      });
    },
  },

  // 키캡: 낱말 하나에 키 하나. 글자 수만큼 넓어지고 ♥ 는 픽셀 하트
  keycaps: {
    need: ["key"],
    draw(g, m, w, h, t, s) {
      const words = (m.text.trim() || "main\ncharacter\nenergy ♥").split("\n").map((l) => l.trim().split(/\s+/).filter(Boolean)).filter((l) => l.length);
      const unit = 100;
      g.font = `400 34px ${PIXEL}`;
      const keys: { s: string; w: number }[][] = [];
      for (const row of words) {
        keys.push([]);
        for (const k of row) {
          const kw = /^[♥♡❤]/.test(k) ? unit : Math.max(unit, g.measureText(k).width + 62);
          const last = keys[keys.length - 1];
          if (last.length && last.reduce((n, x) => n + x.w, 0) + kw > 620) keys.push([]);
          keys[keys.length - 1].push({ s: k, w: kw });
        }
      }
      const shift = (i: number) => (i % 2 ? 26 : 0);
      const wide = Math.max(...keys.map((r, i) => shift(i) + r.reduce((n, k) => n + k.w, 0)));
      const z = Math.min(w / (wide + 8), h / (keys.length * unit + 8));
      const white = dark(t) ? "#3A3436" : "";
      const plain = white ? s.key : s.keyPlain;
      const [sw, sh] = [s.key.width, s.key.height];
      let n = 0;
      g.save();
      g.translate((w - wide * z) / 2, (h - keys.length * unit * z) / 2);
      g.scale(z, z);
      g.imageSmoothingQuality = "high";
      keys.forEach((row, i) => {
        let x = shift(i);
        for (const k of row) {
          const warm = n++ % 3 === (keys.length > 1 ? 0 : 1);
          const pic = warm ? s.keyHot : plain;
          const y = i * unit;
          const [kw, kh] = [k.w - 3, unit - 3];
          // 양 끝은 그대로 두고 가운데만 늘림
          const [cap, end] = [sw * 0.24, kh * 0.48];
          for (const [sx, sW, dx, dW] of [[0, cap, 0, end], [cap, sw - cap * 2, end - 0.4, kw - end * 2 + 0.8], [sw - cap, cap, kw - end, end]]) g.drawImage(pic, sx, 0, sW, sh, x + dx, y, dW, kh);
          g.fillStyle = warm || white ? "#FFFFFF" : "#231D20";
          if (/^[♥♡❤]/.test(k.s)) {
            g.fillStyle = warm ? "#FFFFFF" : "#D93D73";
            pixelHeart(g, x + kw / 2, y + 47, 36);
          } else line(g, k.s, x + kw / 2, y + 57, kw - 40, 34, PIXEL, 400, "center");
          x += k.w;
        }
      });
      g.restore();
    },
  },

  gems: { need: ["gem0", "gem1", "gem2"], draw(g, m, w, h, t, s) { rhinestones(g, m.text.trim() || "Darling", { x: 0, y: 0, w, h }, s, { size: 1.1, color: t === MEMO_TINTS.white ? "" : dark(t) ? "#5B545C" : `color-mix(in srgb, ${t.base} 62%, ${t === MEMO_TINTS.pink ? "#FF86B0" : t.deep})` }); } },
  chrome: { need: [], draw(g, m, w, h, t) { chromeText(g, m.text.trim() || "Angel", w, h, { pink: "#EE8DB0", lilac: "#B495DB", cream: "#DDB778", mint: "#85BEA3", blue: "#83ACDC", white: "#C9C5CC", black: "#4A4449" }[Object.entries(MEMO_TINTS).find(([, v]) => v === t)![0] as MemoTint]); } },

  // 우표: 리넨 천을 뜯어 낸 우표. 큐빅 글씨가 비스듬히 지나가고 소인은 모서리에 걸침
  stamp: {
    need: ["gem0", "gem1", "gem2"],
    lace: "/textures/lace.webp",
    draw(g, m, w, h, t, s) {
      const u = w / 100;
      const base = dark(t) ? "#2A2628" : `color-mix(in srgb, ${t.base} 62%, ${t.deep})`;
      const deep = dark(t) ? "#0F0D0E" : `color-mix(in srgb, ${t.deep} 78%, #2A1A24)`;
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      // 천에 눌러 찍은 레이스
      const band = laceBand(lace, 35 * u, h, deep);
      const lit = laceBand(lace, 35 * u, h, "rgba(255,255,255,0.75)");
      g.globalAlpha = 0.34;
      g.drawImage(lit, 60.4 * u, 0.4 * u);
      g.globalAlpha = 0.42;
      g.drawImage(band, 60 * u, 0);
      g.globalAlpha = 1;
      linen(g, w, h, u);
      crinkle(g, w, h, 8, dark(t) ? 0.12 : 0.2);
      const ink = dark(t) ? "#F1E8E9" : `color-mix(in srgb, ${t.ink} 88%, ${t.deep})`;
      g.fillStyle = ink;
      line(g, "22", 8.4 * u, 27 * u, 30 * u, 27 * u, EDIT);
      line(g, "pairy post", 9 * u, 33.6 * u, 34 * u, 4.6 * u, TYPE);
      paragraph(g, m.text, { x: 9 * u, y: 37 * u, w: 46 * u, h: 17 * u }, 4.6 * u, { font: penOf(m.text) === HAND ? EDIT : TYPE, align: "left", lead: 1.35 });
      // 소인: 왼쪽 아래 모서리에서 잘림
      g.save();
      g.globalAlpha = 0.72;
      g.strokeStyle = ink;
      g.translate(17 * u, h - 13 * u);
      g.rotate(-0.2);
      for (const [r, wide] of [[17, 0.7], [11.5, 0.45]]) {
        g.lineWidth = wide * u;
        g.beginPath();
        g.arc(0, 0, r * u, 0, 7);
        g.stroke();
      }
      line(g, "DEC", 0, -1.2 * u, 18 * u, 5.4 * u, TYPE, 400, "center");
      line(g, "2026", 0, 4.8 * u, 18 * u, 5 * u, TYPE, 400, "center");
      g.lineWidth = 0.7 * u;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        for (let x = 19; x < 62; x++) g.lineTo(x * u, (-9 + i * 5.4 + Math.sin(x * 0.36) * 1.5) * u);
        g.stroke();
      }
      g.restore();
      // 잉크가 군데군데 빠짐
      g.save();
      g.translate(50 * u, h * 0.62);
      g.rotate(-0.17);
      rhinestones(g, m.title || "Darling", { x: -45 * u, y: -21 * u, w: 90 * u, h: 42 * u }, s, { size: 1.12 });
      g.restore();
      // 톱니
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = "#000";
      const [nx, ny] = [13, Math.round((13 * h) / w)];
      for (let i = 0; i <= nx; i++) for (const y of [0, h]) { g.beginPath(); g.arc((i * w) / nx, y, 2.35 * u, 0, 7); g.fill(); }
      for (let i = 0; i <= ny; i++) for (const x of [0, w]) { g.beginPath(); g.arc(x, (i * h) / ny, 2.35 * u, 0, 7); g.fill(); }
      g.restore();
    },
  },

  // 레이스 폴더: 오른쪽 탭, 왼쪽을 세로로 지나는 검은 레이스와 리본. 제목은 큐빅
  tabfolder: {
    need: ["gem0", "gem1", "gem2", "bowsoft"],
    lace: "/textures/lace.webp",
    draw(g, m, w, h, t, s) {
      const u = w / 100;
      const face = dark(t) ? "#2B2729" : `color-mix(in srgb, ${t.base} 88%, #ffffff)`;
      const back = () => {
        g.beginPath();
        g.moveTo(52 * u, 7 * u);
        g.bezierCurveTo(57 * u, 7 * u, 57 * u, 0, 63 * u, 0);
        g.lineTo(94 * u, 0);
        g.quadraticCurveTo(100 * u, 0, 100 * u, 6 * u);
        g.lineTo(100 * u, 30 * u);
        g.lineTo(0, 30 * u);
        g.lineTo(0, 12 * u);
        g.quadraticCurveTo(0, 7 * u, 5 * u, 7 * u);
        g.closePath();
      };
      back();
      g.fillStyle = dark(t) ? "#F3EDEC" : "#211D1F";
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = dark(t) ? "#211D1F" : "#FBF6F4";
      for (let y = 1, k = 0; y < 14; y += 2.3, k++) for (let x = k % 2 ? 2.3 : 0; x < 101; x += 4.6) { g.beginPath(); g.arc(x * u, y * u, 0.72 * u, 0, 7); g.fill(); }
      g.restore();
      const front = () => rounded(g, 0, 12 * u, w, h - 12 * u, 5 * u);
      g.save();
      g.shadowColor = "rgba(40,16,28,0.45)";
      g.shadowBlur = 1.6 * u;
      g.fillStyle = face;
      front();
      g.fill();
      g.restore();
      g.save();
      front();
      g.clip();
      crinkle(g, w, h, 44, dark(t) ? 0.14 : 0.3);
      grain(g, w, h, 0.07);
      // 도톰하게 부푼 가장자리
      g.shadowColor = dark(t) ? "rgba(0,0,0,0.8)" : `color-mix(in srgb, ${t.deep} 85%, transparent)`;
      g.shadowBlur = 7 * u;
      g.strokeStyle = dark(t) ? "#141112" : `color-mix(in srgb, ${t.base} 60%, ${t.deep})`;
      g.lineWidth = 1.2 * u;
      front();
      g.stroke();
      g.shadowBlur = 0;
      // 레이스 아래 얇은 흰 천
      g.fillStyle = dark(t) ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.5)";
      g.fillRect(9 * u, 12 * u, 23 * u, h);
      const band = laceBand(lace, 27 * u, h, dark(t) ? "#EFE6E5" : "#1A1618");
      g.shadowColor = "rgba(40,16,28,0.4)";
      g.shadowBlur = 0.8 * u;
      g.shadowOffsetY = 0.3 * u;
      g.drawImage(band, 7 * u, 8 * u);
      g.restore();
      g.save();
      g.shadowColor = "rgba(40,16,28,0.42)";
      g.shadowBlur = 1.4 * u;
      g.shadowOffsetY = 0.7 * u;
      g.translate(20.5 * u, 40 * u);
      g.rotate(-0.06);
      const bw = 36 * u;
      g.drawImage(s.bowsoft, -bw / 2, (-bw * s.bowsoft.height) / s.bowsoft.width / 2, bw, (bw * s.bowsoft.height) / s.bowsoft.width);
      g.restore();
      const both = !!m.text.trim();
      rhinestones(g, m.title || "Diary", { x: 39 * u, y: (both ? 24 : 28) * u, w: 56 * u, h: 28 * u }, s, { size: 1.15 });
      g.fillStyle = dark(t) ? "#F4EEED" : t.ink;
      paragraph(g, m.text, { x: 42 * u, y: 53 * u, w: 50 * u, h: h - 59 * u }, 4.6 * u, { font: penOf(m.text) === HAND ? EDIT : TYPE, lead: 1.4 });
    },
  },

  // 초대장: 비치는 봉투에서 카드가 비스듬히 올라옴
  invite: {
    need: ["gem0", "gem1", "gem2"],
    draw(g, m, w, h, t, s) {
      const u = w / 100;
      const H = h / u;
      const tone = dark(t) ? { in: "#1D1A1C", film: "rgba(38,33,36,0.8)", edge: "rgba(255,255,255,0.35)" } : { in: `color-mix(in srgb, ${t.base} 66%, ${t.deep})`, film: `color-mix(in srgb, ${t.base} 62%, ${t.deep} 14%)`, edge: "rgba(255,255,255,0.75)" };
      const [ex, ey, ew] = [5, 43, 90];
      const eh = H - ey - 2;
      const poly = (k: G, pts: number[][]) => { k.beginPath(); pts.forEach(([x, y]) => k.lineTo(x * u, y * u)); k.closePath(); };
      // 뒤로 젖힌 뚜껑
      g.fillStyle = dark(t) ? "#332E31" : `color-mix(in srgb, ${t.base} 72%, ${t.deep})`;
      g.beginPath();
      g.moveTo(ex * u, ey * u);
      g.lineTo(44 * u, 6 * u);
      g.quadraticCurveTo(50 * u, 1 * u, 56 * u, 6 * u);
      g.lineTo((ex + ew) * u, ey * u);
      g.closePath();
      g.fill();
      crinkle(g, w, h, 71, 0.4);
      g.fillStyle = tone.in;
      rounded(g, ex * u, ey * u, ew * u, eh * u, [0, 0, 1.6 * u, 1.6 * u]);
      g.fill();
      // 카드
      const [card, k] = makeCanvas(76 * u, 62 * u);
      k.fillStyle = "#FBF8F6";
      k.fillRect(0, 0, card.width, card.height);
      crinkle(k, card.width, card.height, 15, 0.34);
      grain(k, card.width, card.height, 0.08);
      k.fillStyle = "#231D20";
      const title = m.title || "Come over";
      const kor = penOf(title) === HAND;
      line(k, title, 38 * u, 21 * u, 66 * u, (kor ? 12 : 21) * u, kor ? EDIT : flourish(title), 400, "center");
      k.fillStyle = dark(t) ? "#8E2C50" : `color-mix(in srgb, ${t.deep} 60%, #B52A5E)`;
      for (const x of [6, 70]) pixelHeart(k, x * u, 7 * u, 4 * u);
      k.fillStyle = "#231D20";
      const text = m.text.trim() || "sat 12.26, 6 pm\nmy place";
      paragraph(k, text, { x: 7 * u, y: 25 * u, w: 62 * u, h: 16 * u }, 5 * u, { font: penOf(text) === HAND ? EDIT : TYPE, lead: 1.4 });
      g.save();
      g.translate(52 * u, 42 * u);
      g.rotate(-0.13);
      g.shadowColor = "rgba(40,16,28,0.42)";
      g.shadowBlur = 2 * u;
      g.shadowOffsetY = 0.8 * u;
      g.drawImage(card, -38 * u, -27 * u);
      g.restore();
      // 앞면: 비치는 종이 세 장
      const film = (pts: number[][], a: number) => {
        const [c, q] = makeCanvas(w, h);
        q.fillStyle = tone.film;
        poly(q, pts);
        q.fill();
        crinkle(q, w, h, 38, 0.3);
        g.save();
        g.beginPath();
        g.roundRect(0, ey * u, w, eh * u, [0, 0, 2 * u, 2 * u]);
        g.clip();
        g.globalAlpha = a;
        g.shadowColor = "rgba(40,16,28,0.4)";
        g.shadowBlur = 1.2 * u;
        g.drawImage(c, 0, 0);
        g.shadowColor = "transparent";
        g.globalAlpha = 1;
        g.strokeStyle = tone.edge;
        g.lineWidth = 0.22 * u;
        poly(g, pts);
        g.stroke();
        g.restore();
      };
      const [l, r, b, mid] = [ex, ex + ew, ey + eh, ey + eh * 0.56];
      film([[l, ey], [49, mid], [l, b]], 0.8);
      film([[r, ey], [51, mid], [r, b]], 0.8);
      film([[l, b], [47, mid - 3], [50, mid - 4.6], [53, mid - 3], [r, b]], 0.88);
      // 봉한 자리에 큐빅 하나
      const z = 9 * u;
      g.save();
      g.shadowColor = "rgba(40,16,28,0.5)";
      g.shadowBlur = 1 * u;
      g.shadowOffsetY = 0.5 * u;
      g.drawImage(s.gem1, 50 * u - z / 2, (mid + 1) * u - z / 2, z, z);
      g.restore();
      twinkle(g, 48.6 * u, (mid - 0.8) * u, 4 * u);
    },
  },
};
/** 이 소품에 필요한 그림을 받아 색까지 입힘 */
export async function realProp(m: Memo) {
  const real = REAL[m.style];
  if (!real) return null;
  const black = m.tint === "black";
  const s: Sprites = {};
  await Promise.all(real.need.map(async (n) => (s[n] = await sprite(n, DYE[m.tint], black))));
  if (m.style === "keycaps") {
    s.keyPlain = await sprite("key", "#FBF8F6", false);
    s.keyHot = await sprite("key", { pink: "#F0699B", lilac: "#9C7CC8", cream: "#D3A25E", mint: "#6FA88C", blue: "#6D9BD0", white: "#F0699B", black: "#D93D73" }[m.tint], false);
  }
  if (real.lace) lace = await image(real.lace);
  return (g: G, w: number, h: number) => real.draw(g, m, w, h, MEMO_TINTS[m.tint], s);
}
