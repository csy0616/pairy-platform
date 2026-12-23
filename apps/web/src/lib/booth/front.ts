// 사진 프레임: 컷마다 사람 앞에 덮는 틀 (기본 · 레이스 · 큐빅 · 포인트). 색을 바꿀 수 있고, 가로 · 세로 어디에나 맞게 canvas 로 그림
//   보석 · 꽃 · 크롬 장식은 직접 3D 로 만든 조각(public/parts), 천 무늬는 public/backgrounds

import { drawCover, loadImage, makeCanvas } from "@/lib/image";
import { strokeInk } from "./ink";
import type { Rect } from "./layout";

type G = CanvasRenderingContext2D;
export const FRONT_COLORS = { white: "#FFFFFF", pink: "#FF9CC8", red: "#F0527E", blue: "#8FC1F5", lavender: "#C3B0F2", mint: "#A5E6D6", black: "#1F1A22" } as const;
export type FrontColor = keyof typeof FRONT_COLORS;
/** 레이스 뒤에 깔거나 글씨에 쓰는 진한 짝 */
const DEEP: Record<FrontColor, string> = { white: "#A79FA8", pink: "#E0347F", red: "#A81743", blue: "#2D68C4", lavender: "#7753C9", mint: "#2F9C86", black: "#000000" };
/** 바탕으로 넓게 칠할 때 쓰는 연한 색 */
const SOFT: Record<FrontColor, string> = { white: "#F3F0F3", pink: "#FBD0E0", red: "#F58AA8", blue: "#C5DFF8", lavender: "#DDD2F7", mint: "#CDEFE6", black: "#2A262C" };

// ---------- 조각 ----------
const PART = {
  stone0: "/parts/stone0.webp",
  stone1: "/parts/stone1.webp",
  stone2: "/parts/stone2.webp",
  bead: "/parts/bead.webp",
  corner: "/parts/corner.webp",
  mid: "/parts/mid.webp",
  flower: "/parts/flower.webp",
  cream: "/parts/cream.webp",
  berry: "/parts/berry.webp",
  clover: "/parts/clover.webp",
  tube: "/parts/tubestar.webp",
  bunny: "/stickers/angelbunny.webp",
  cotton: "/stickers/fabricstars.webp",
  crumple: "/textures/crumple.webp",
  flare: "/stickers/lightflare.webp",
  drop: "/stickers/crystaldrop.webp",
  key: "/ui/cam-key.webp",
  dial: "/ui/cam-dial.webp",
  strap: "/stickers/starstrap.webp",
  bow: "/stickers/dotbow.webp",
  leopard: "/backgrounds/leopink.webp",
  quilt: "/backgrounds/quiltpink.webp",
  glitter: "/backgrounds/glitsilver.webp",
  steel: "/backgrounds/steel.webp",
} as const;
type Part = keyof typeof PART;
const loaded = new Map<Part, Promise<HTMLImageElement>>();
function part(p: Part) {
  if (!loaded.has(p)) {
    const i = loadImage(PART[p]);
    loaded.set(p, i);
    i.catch(() => loaded.delete(p));
  }
  return loaded.get(p)!;
}

// ---------- 그리기 도구 ----------
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const dot = (g: G, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
function heart(g: G, x: number, y: number, s: number) {
  g.beginPath();
  g.moveTo(x, y + s * 0.85);
  g.bezierCurveTo(x - s * 1.55, y - s * 0.15, x - s * 0.75, y - s * 1.15, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.75, y - s * 1.15, x + s * 1.55, y - s * 0.15, x, y + s * 0.85);
  g.fill();
}
const box = (w: number, h: number, m: number, k: number, foot = 0) => {
  const [a, b, c, d] = [m, m, w - m, h - m - foot];
  return `M${a + k} ${b}H${c - k}Q${c} ${b} ${c} ${b + k}V${d - k}Q${c} ${d} ${c - k} ${d}H${a + k}Q${a} ${d} ${a} ${d - k}V${b + k}Q${a} ${b} ${a + k} ${b}Z`;
};
const oval = (w: number, h: number, mx: number, my: number) => `M${mx} ${h / 2}A${w / 2 - mx} ${h / 2 - my} 0 1 1 ${w - mx} ${h / 2}A${w / 2 - mx} ${h / 2 - my} 0 1 1 ${mx} ${h / 2}Z`;
/** 얼굴이 잘 들어가게 옆이 통통한 하트 */
const bigHeart = (w: number, h: number) => {
  const X = (v: number) => (w * v) / 100;
  const Y = (v: number) => (h * v) / 100;
  return `M${X(50)} ${Y(19)}C${X(43)} ${Y(5)} ${X(23)} ${Y(3)} ${X(12)} ${Y(14)}C${X(1)} ${Y(26)} ${X(4)} ${Y(48)} ${X(15)} ${Y(64)}C${X(25)} ${Y(78)} ${X(40)} ${Y(86)} ${X(50)} ${Y(96)}C${X(60)} ${Y(86)} ${X(75)} ${Y(78)} ${X(85)} ${Y(64)}C${X(96)} ${Y(48)} ${X(99)} ${Y(26)} ${X(88)} ${Y(14)}C${X(77)} ${Y(3)} ${X(57)} ${Y(5)} ${X(50)} ${Y(19)}Z`;
};
/** 바탕 선을 따라 부푼 테두리. 크게 부풀리면 구름, 잘게 하면 레이스 */
function puffy(base: string, bump: number) {
  const pts = along(base, bump);
  return `${pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const r = (Math.hypot(q.x - p.x, q.y - p.y) / 2) * 1.04;
    return `${i ? "" : `M${p.x} ${p.y}`}A${r} ${r} 0 0 1 ${q.x} ${q.y}`;
  }).join("")}Z`;
}
/** 선을 따라 gap 간격으로 찍을 자리 */
function along(d: string, gap: number) {
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", d);
  const total = p.getTotalLength();
  const n = Math.max(2, Math.round(total / gap));
  return Array.from({ length: n }, (_, i) => p.getPointAtLength((total * i) / n));
}
const shadow = (g: G, blur: number, y: number, a = 0.4) => {
  g.shadowColor = `rgba(40,12,28,${a})`;
  g.shadowBlur = blur;
  g.shadowOffsetY = y;
};
const plain = (g: G) => {
  g.shadowColor = "transparent";
  g.shadowBlur = g.shadowOffsetY = 0;
};
function sprite(g: G, img: HTMLImageElement, x: number, y: number, w: number, rot = 0, flip = [1, 1]) {
  g.save();
  g.translate(x, y);
  g.rotate((rot * Math.PI) / 180);
  g.scale(flip[0], flip[1]);
  const h = (w * img.naturalHeight) / img.naturalWidth;
  g.drawImage(img, -w / 2, -h / 2, w, h);
  g.restore();
}
/** 큐빅을 한 알씩. 알마다 면이 달라서 줄지어도 반짝여 보임 */
async function stones(g: G, d: string, size: number, seed = 1) {
  const kinds = await Promise.all([part("stone0"), part("stone1"), part("stone2")]);
  const r = rng(seed);
  shadow(g, size * 0.3, size * 0.14, 0.5);
  for (const p of along(d, size * 1.01)) sprite(g, kinds[Math.floor(r() * 3)], p.x, p.y, size, r() * 360);
  plain(g);
}
/** 색 유리구슬: 회색 구슬에 색을 곱함 */
async function beads(g: G, d: string, size: number, color: string) {
  const b = await part("bead");
  const [c, q] = makeCanvas(b.naturalWidth, b.naturalHeight);
  q.drawImage(b, 0, 0);
  q.globalCompositeOperation = "multiply";
  q.fillStyle = color;
  q.fillRect(0, 0, c.width, c.height);
  q.globalCompositeOperation = "destination-in";
  q.drawImage(b, 0, 0);
  const s = await part("stone1");
  shadow(g, size * 0.3, size * 0.14, 0.45);
  along(d, size * 0.98).forEach((p, i) => {
    if (i % 4 === 3) return sprite(g, s, p.x, p.y, size * 0.62, i * 40);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(i * 1.3);
    g.drawImage(c, -size / 2, -size / 2, size, size);
    g.restore();
  });
  plain(g);
}
/** 회색으로 만든 조각에 색을 입힘 */
async function dyed(p: Part, color: string, lift = 0.24) {
  const i = await part(p);
  const [c, q] = makeCanvas(i.naturalWidth, i.naturalHeight);
  q.drawImage(i, 0, 0);
  // 회색 그대로 곱하면 색이 탁해져서 먼저 밝힘
  q.globalCompositeOperation = "lighter";
  q.globalAlpha = lift;
  q.drawImage(i, 0, 0);
  q.globalAlpha = 1;
  q.globalCompositeOperation = "multiply";
  q.fillStyle = color;
  q.fillRect(0, 0, c.width, c.height);
  q.globalCompositeOperation = "destination-in";
  q.drawImage(i, 0, 0);
  return c;
}
function put(g: G, c: HTMLCanvasElement, x: number, y: number, w: number, rot = 0) {
  g.save();
  g.translate(x, y);
  g.rotate((rot * Math.PI) / 180);
  const h = (w * c.height) / c.width;
  g.drawImage(c, -w / 2, -h / 2, w, h);
  g.restore();
}
/** 앱 글꼴로 한 줄 */
async function words(g: G, text: string, x: number, y: number, px: number, family: "Pixel" | "Serif" | "Flourish" | "Type", color: string, align: CanvasTextAlign = "left", max?: number, bold = 0) {
  const back = family === "Pixel" ? "monospace" : family === "Type" ? "monospace" : `"Gowun Batang", serif`;
  const font = `${px}px "Pairy ${family}", ${back}`;
  await document.fonts.load(font, text).catch(() => {});
  g.font = font;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(text, x, y, max);
  if (!bold) return;
  g.lineWidth = px * bold;
  g.lineJoin = "round";
  g.strokeStyle = color;
  g.strokeText(text, x, y, max);
}
/** 비눗방울 하나 */
function bubble(g: G, x: number, y: number, r: number) {
  const a = g.createRadialGradient(x, y, r * 0.55, x, y, r);
  a.addColorStop(0, "rgba(255,255,255,0)");
  a.addColorStop(0.72, "rgba(190,225,255,0.22)");
  a.addColorStop(0.88, "rgba(255,190,232,0.55)");
  a.addColorStop(0.96, "rgba(178,246,226,0.75)");
  a.addColorStop(1, "rgba(255,255,255,0.9)");
  g.fillStyle = a;
  dot(g, x, y, r);
  g.fillStyle = "rgba(255,255,255,0.92)";
  g.beginPath();
  g.ellipse(x - r * 0.42, y - r * 0.46, r * 0.23, r * 0.11, -0.75, 0, 7);
  g.fill();
  g.fillStyle = "rgba(255,255,255,0.6)";
  dot(g, x + r * 0.46, y + r * 0.5, r * 0.07);
}
/** 음표 */
function note(g: G, x: number, y: number, s: number, color: string, pair: boolean, rot = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.fillStyle = g.strokeStyle = color;
  g.lineWidth = s * 0.09;
  g.lineCap = "round";
  for (const dx of pair ? [0, s * 0.62] : [0]) {
    g.beginPath();
    g.ellipse(dx, 0, s * 0.2, s * 0.15, -0.4, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(dx + s * 0.17, -s * 0.04);
    g.lineTo(dx + s * 0.17, -s * 0.8);
    g.stroke();
  }
  g.lineWidth = s * (pair ? 0.17 : 0.1);
  g.lineCap = "butt";
  g.beginPath();
  if (pair) {
    g.moveTo(s * 0.125, -s * 0.76);
    g.lineTo(s * 0.835, -s * 0.76);
  } else {
    g.moveTo(s * 0.17, -s * 0.8);
    g.quadraticCurveTo(s * 0.24, -s * 0.5, s * 0.44, -s * 0.42);
  }
  g.stroke();
  g.restore();
}
const today = () => {
  const d = new Date();
  return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), month: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][d.getMonth()] };
};
/** 무채색을 골랐을 때도 어울리게 쓰는 포인트 색 */
const point = (k: FrontColor) => (k === "white" ? "#F29BBE" : k === "black" ? "#8D8794" : FRONT_COLORS[k]);

async function flares(g: G, w: number, h: number, seed: number, list: [number, number, number][]) {
  const f = await part("flare");
  const r = rng(seed);
  for (const [x, y, s] of list) sprite(g, f, x * w, y * h, s * Math.min(w, h), (r() - 0.5) * 24);
}
/** 천 · 금속 무늬를 고른 색으로 */
async function cloth(g: G, p: "leopard" | "quilt" | "glitter" | "steel", w: number, h: number, color: FrontColor) {
  drawCover(g, await part(p), 0, 0, w, h);
  if ((p === "leopard" || p === "quilt") && color === "pink") return;
  if (p === "glitter" || p === "steel") {
    if (color === "white") return;
    if (p === "glitter") {
      // 색을 먼저 깔고 알갱이의 밝고 어두운 것만 얹어야 탁해지지 않음
      g.fillStyle = color === "black" ? "#2A262C" : FRONT_COLORS[color];
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "hard-light";
      g.globalAlpha = 0.75;
      drawCover(g, await part(p), 0, 0, w, h);
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
      return;
    }
    g.globalCompositeOperation = "multiply";
    g.fillStyle = color === "black" ? "#6B676F" : SOFT[color];
  } else {
    const grey = color === "white" || color === "black";
    g.globalCompositeOperation = grey ? "saturation" : "hue";
    g.fillStyle = grey ? "#808080" : DEEP[color];
  }
  g.fillRect(0, 0, w, h);
  if (p === "quilt" && color === "black") {
    g.globalCompositeOperation = "multiply";
    g.fillStyle = "#4A464E";
    g.fillRect(0, 0, w, h);
  }
  g.globalCompositeOperation = "source-over";
}
/** 가운데가 뚫린 판. 사진 위로 살짝 그림자가 져서 종이를 덧댄 것처럼 보임 */
async function mat(g: G, w: number, h: number, window: string, paint: (l: G) => void | Promise<void>, soft = 0) {
  const [c, l] = makeCanvas(w, h);
  await paint(l);
  l.globalCompositeOperation = "destination-out";
  l.fillStyle = "#000";
  if (soft) {
    l.shadowColor = "#000";
    l.shadowBlur = soft;
  }
  l.fill(new Path2D(window));
  if (!soft) shadow(g, w * 0.018, w * 0.005, 0.42);
  g.drawImage(c, 0, 0);
  plain(g);
}
const wash = (g: G, w: number, h: number, c: string | CanvasGradient) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};
function dotted(g: G, w: number, h: number, gap: number, r: number, color: string) {
  g.fillStyle = color;
  for (let y = 0, i = 0; y <= h + gap; y += gap / 2, i++) for (let x = i % 2 ? gap / 2 : 0; x <= w + gap; x += gap) dot(g, x, y, r);
}
/** 필기체 한 마디: 흰 테두리에 색 글자 */
async function script(g: G, text: string, x: number, y: number, px: number, color: string, rot = -6) {
  const font = `${px}px "Pairy Script", cursive`;
  await document.fonts.load(font, text).catch(() => {});
  g.save();
  g.translate(x, y);
  g.rotate((rot * Math.PI) / 180);
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  shadow(g, px * 0.12, px * 0.03, 0.3);
  g.strokeStyle = "#FFFFFF";
  g.lineWidth = px * 0.17;
  g.strokeText(text, 0, 0);
  plain(g);
  g.lineWidth = px * 0.045;
  g.strokeStyle = color;
  g.strokeText(text, 0, 0);
  g.fillStyle = color;
  g.fillText(text, 0, 0);
  g.restore();
}

/** 구멍 뚫린 레이스 띠 (위쪽 기준). 구멍으로 뒤가 비쳐 보임 */
function lace(w: number, h: number, color: string, kind: "heart" | "flower") {
  const [c, g] = makeCanvas(w, h);
  const n = Math.max(3, Math.round(w / (h * 1.15)));
  const step = w / n;
  const base = h * 0.6;
  const r = Math.min(step * 0.5, h * 0.36);
  g.fillStyle = color;
  g.fillRect(0, 0, w, base + 1.5); // 살짝 겹쳐야 이음매가 안 보임
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5);
    g.beginPath();
    g.ellipse(x, base, step * 0.5, r * 0.82, 0, 0, Math.PI);
    g.fill();
    for (let k = 0; k <= 8; k++) {
      const a = (Math.PI * k) / 8;
      dot(g, x + Math.cos(a) * step * 0.48, base + Math.sin(a) * r * 0.84, h * 0.055); // 가장자리 올록볼록
    }
  }
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i <= n; i++) {
    const x = step * (i + 0.5);
    if (i < n) {
      if (kind === "heart") heart(g, x, h * 0.45, h * 0.19);
      else {
        for (let k = 0; k < 5; k++) {
          const a = (Math.PI * 2 * k) / 5 - Math.PI / 2;
          dot(g, x + Math.cos(a) * h * 0.13, h * 0.44 + Math.sin(a) * h * 0.13, h * 0.075);
        }
      }
      for (let k = 1; k < 8; k++) {
        const a = (Math.PI * k) / 8;
        dot(g, x + Math.cos(a) * step * 0.4, base + Math.sin(a) * r * 0.62, h * 0.022);
      }
      for (const k of [-1, 0, 1]) dot(g, x + k * step * 0.17, h * 0.12, h * 0.024);
    }
    heart(g, step * i, h * 0.32, h * 0.075);
    heart(g, step * i - step * 0.13, h * 0.53, h * 0.045);
    heart(g, step * i + step * 0.13, h * 0.53, h * 0.045);
  }
  return c;
}
function band(g: G, h: number, piece: HTMLCanvasElement) {
  shadow(g, piece.height * 0.12, piece.height * 0.03, 0.35);
  g.drawImage(piece, 0, 0);
  g.save();
  g.translate(0, h);
  g.scale(1, -1);
  g.drawImage(piece, 0, 0);
  g.restore();
  plain(g);
}
/** 도일리: 창 둘레를 도는 레이스 조각 */
function doily(g: G, w: number, h: number, mx: number, my: number, color: string, s: number) {
  const pts = along(oval(w, h, mx, my), s);
  shadow(g, s * 0.25, s * 0.08, 0.35);
  g.fillStyle = color;
  g.beginPath();
  for (const p of pts) {
    g.moveTo(p.x + s * 0.62, p.y);
    g.arc(p.x, p.y, s * 0.62, 0, Math.PI * 2);
  }
  g.fill();
  plain(g);
  const back = g.globalCompositeOperation;
  g.globalCompositeOperation = "destination-out";
  for (const p of pts) {
    const a = Math.atan2((p.y - h / 2) / (h / 2 - my), (p.x - w / 2) / (w / 2 - mx));
    const [ox, oy] = [Math.cos(a), Math.sin(a)];
    heart(g, p.x + ox * s * 0.12, p.y + oy * s * 0.12, s * 0.2);
    for (let k = -2; k <= 2; k++) dot(g, p.x + Math.cos(a + k * 0.5) * s * 0.48, p.y + Math.sin(a + k * 0.5) * s * 0.48, s * 0.055);
  }
  g.globalCompositeOperation = back;
}

/** 카메라 몸체 색 */
const BODY: Record<FrontColor, string> = { white: "#D5D8DC", pink: "#F0C4D3", red: "#D64A6E", blue: "#B7D1EC", lavender: "#D0C3EC", mint: "#BCE0D6", black: "#302E33" };
/** 겹꽃잎 장미 */
function rose(g: G, x: number, y: number, r: number, color: string, deep: string, rot = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  const petal = (a: number, at: number, size: number) => {
    g.save();
    g.rotate(a);
    const p = g.createRadialGradient(at * 0.2, 0, size * 0.1, at, 0, size * 1.06);
    p.addColorStop(0, deep);
    p.addColorStop(0.34, deep);
    p.addColorStop(0.72, color);
    p.addColorStop(0.93, color);
    p.addColorStop(1, "#FFF4F8");
    g.fillStyle = p;
    g.beginPath();
    g.ellipse(at, 0, size * 0.92, size, 0, 0, 7);
    g.fill();
    g.restore();
  };
  [[6, 0.5, 0.52], [5, 0.33, 0.42], [4, 0.19, 0.32], [3, 0.09, 0.22]].forEach(([n, at, size], j) => {
    for (let i = 0; i < n; i++) petal((i / n) * 6.2832 + j * 0.7, at * r, size * r);
    if (!j) plain(g); // 그림자는 맨 바깥 잎만
  });
  g.fillStyle = deep;
  g.globalAlpha = 0.75;
  g.beginPath();
  g.ellipse(0, 0, r * 0.09, r * 0.055, 0.6, 0, 7);
  g.fill();
  g.restore();
}
function leaf(g: G, x: number, y: number, s: number, rot: number) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  const p = g.createLinearGradient(0, -s * 0.4, 0, s * 0.4);
  p.addColorStop(0, "#A9C49A");
  p.addColorStop(1, "#6C8C62");
  g.fillStyle = p;
  g.beginPath();
  g.moveTo(-s, 0);
  g.quadraticCurveTo(-s * 0.1, -s * 0.75, s, 0);
  g.quadraticCurveTo(-s * 0.1, s * 0.75, -s, 0);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.45)";
  g.lineWidth = s * 0.07;
  g.beginPath();
  g.moveTo(-s * 0.9, 0);
  g.lineTo(s * 0.8, 0);
  g.stroke();
  g.restore();
}
/** 색연필 결: 종이의 오돌토돌한 데는 덜 칠해짐. 한 방향으로 그은 줄이 보이게 */
let grain: HTMLCanvasElement | null = null;
function grainTile() {
  if (grain) return grain;
  const [c, q] = makeCanvas(360, 360);
  const r = rng(77);
  for (let i = 0; i < 5200; i++) {
    q.strokeStyle = `rgba(0,0,0,${0.1 + r() * 0.5})`;
    q.lineWidth = 0.5 + r() * 1.5;
    const [x, y, n] = [r() * 360, r() * 360, 5 + r() * 26];
    q.beginPath();
    q.moveTo(x, y);
    q.lineTo(x + n, y + (r() - 0.5) * 1.6);
    q.stroke();
  }
  return (grain = c);
}
function crayon(g: G, w: number, h: number, seed: number, angle: number, paint: (q: G) => void, under?: string) {
  const [c, q] = makeCanvas(w, h);
  paint(q);
  if (under) {
    // 사진이 결 사이로 비치지 않게 같은 모양의 종이를 먼저 깖
    const [b, l] = makeCanvas(w, h);
    l.drawImage(c, 0, 0);
    l.globalCompositeOperation = "source-in";
    wash(l, w, h, under);
    g.drawImage(b, 0, 0);
    plain(g);
  }
  q.globalCompositeOperation = "destination-out";
  const tile = q.createPattern(grainTile(), "repeat")!;
  const k = Math.min(w, h) / 900;
  tile.setTransform(new DOMMatrix().rotate((angle * 180) / Math.PI).scale(k).translate(seed * 37, seed * 53));
  q.globalAlpha = 0.62;
  q.fillStyle = tile;
  q.fillRect(0, 0, w, h);
  g.drawImage(c, 0, 0);
}
/** 손으로 그은 듯 살짝 흔들리는 창 */
function wobble(w: number, h: number, m: number, u: number) {
  const r = rng(Math.round(m * 7));
  const j = () => (r() - 0.5) * 1.1 * u;
  const side = (x0: number, y0: number, x1: number, y1: number) => {
    const n = 7;
    return Array.from({ length: n }, (_, i) => `L${x0 + ((x1 - x0) * (i + 1)) / n + j()} ${y0 + ((y1 - y0) * (i + 1)) / n + j()}`).join("");
  };
  return `M${m} ${m}${side(m, m, w - m, m)}${side(w - m, m, w - m, h - m)}${side(w - m, h - m, m, h - m)}${side(m, h - m, m, m)}Z`;
}
function daisy(g: G, x: number, y: number, r: number, color: string, heartColor: string, rot: number) {
  g.fillStyle = color;
  for (let i = 0; i < 8; i++) {
    const a = rot + (i / 8) * 6.2832;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.46, r * 0.22, a, 0, 7);
    g.fill();
  }
  g.fillStyle = heartColor;
  dot(g, x, y, r * 0.27);
}
function tulip(g: G, x: number, y: number, r: number, color: string, deep: string, rot: number) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  for (const [fill, k] of [[deep, 1], [color, 0]] as [string, number][]) {
    g.fillStyle = fill;
    g.beginPath();
    if (k) {
      g.moveTo(-r * 0.3, 0);
      g.lineTo(0, -r * 1.35);
      g.lineTo(r * 0.3, 0);
    } else {
      g.moveTo(0, r * 0.25);
      g.bezierCurveTo(-r * 0.95, r * 0.2, -r * 0.8, -r * 0.6, -r * 0.62, -r * 1.15);
      g.quadraticCurveTo(-r * 0.2, -r * 0.85, 0, -r * 0.4);
      g.quadraticCurveTo(r * 0.2, -r * 0.85, r * 0.62, -r * 1.15);
      g.bezierCurveTo(r * 0.8, -r * 0.6, r * 0.95, r * 0.2, 0, r * 0.25);
    }
    g.fill();
  }
  g.restore();
}

// ---------- 프레임 ----------
type Draw = (g: G, w: number, h: number, color: FrontColor, c: string) => void | Promise<void>;
type Front = { label: string; draw: Draw };
const short = (w: number, h: number) => Math.min(w, h);
const clear = (l: G, w: number, h: number) => l.clearRect(0, 0, w, h);

export const FRONTS = {
  none: { label: "없음", draw: () => {} },
  line: {
    label: "얇은 선",
    draw: (g, w, h, _, c) => {
      const u = short(w, h);
      g.strokeStyle = c;
      g.lineWidth = u * 0.009;
      g.strokeRect(u * 0.05, u * 0.05, w - u * 0.1, h - u * 0.1);
    },
  },
  border: { label: "테두리", draw: (g, w, h, _, c) => mat(g, w, h, box(w, h, short(w, h) * 0.055, 0), (l) => wash(l, w, h, c)) },
  round: { label: "둥근 창", draw: (g, w, h, _, c) => mat(g, w, h, box(w, h, short(w, h) * 0.05, short(w, h) * 0.16), (l) => wash(l, w, h, c)) },
  instant: {
    label: "즉석사진",
    draw: (g, w, h, k, c) => mat(g, w, h, box(w, h, short(w, h) * 0.06, short(w, h) * 0.008, short(w, h) * 0.13), (l) => wash(l, w, h, k === "white" ? "#FBF9F5" : c)),
  },
  arch: {
    label: "아치 창",
    draw: (g, w, h, _, c) => {
      const m = short(w, h) * 0.06;
      const r = Math.min((w - m * 2) / 2, h * 0.42);
      return mat(g, w, h, `M${m} ${h - m}V${m + r}A${w / 2 - m} ${r} 0 0 1 ${w - m} ${m + r}V${h - m}Z`, (l) => wash(l, w, h, c));
    },
  },
  film: {
    label: "필름",
    draw: (g, w, h, k, c) => {
      // 긴 쪽을 따라 구멍이 난 필름
      const tall = h > w;
      const [L, S] = tall ? [h, w] : [w, h];
      const e = S * 0.1;
      const n = Math.round(L / (S * 0.105));
      const at = (a: number, b: number, aw: number, bw: number): [number, number, number, number] => (tall ? [b, a, bw, aw] : [a, b, aw, bw]);
      g.fillStyle = k === "white" ? "#17141A" : c;
      g.fillRect(...at(0, 0, L, e));
      g.fillRect(...at(0, S - e, L, e));
      g.fillStyle = k === "black" ? "#EDE6EA" : "#FFFFFF";
      for (let i = 0; i < n; i++)
        for (const b of [e * 0.3, S - e * 0.74]) {
          g.beginPath();
          g.roundRect(...at((L * (i + 0.24)) / n, b, (L * 0.52) / n, e * 0.44), e * 0.09);
          g.fill();
        }
    },
  },
  finder: {
    label: "뷰파인더",
    draw: async (g, w, h, _, c) => {
      const u = short(w, h) / 100;
      const m = 7 * u;
      const k = 13 * u;
      g.strokeStyle = c;
      g.lineWidth = 0.9 * u;
      shadow(g, u, 0, 0.5);
      for (const [x, y, sx, sy] of [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]]) {
        g.beginPath();
        g.moveTo(x + k * sx, y);
        g.lineTo(x, y);
        g.lineTo(x, y + k * sy);
        g.stroke();
      }
      g.fillStyle = "#FF3B4E";
      dot(g, m + 5 * u, m + 6 * u, 1.7 * u);
      const font = `${6.4 * u}px "Pairy Pixel", monospace`;
      await document.fonts.load(font, "REC").catch(() => {});
      g.font = font;
      g.fillStyle = c;
      g.textBaseline = "middle";
      g.fillText("REC", m + 8.4 * u, m + 6.2 * u);
      g.lineWidth = 0.6 * u;
      const [bx, by] = [w - m - 14 * u, m + 3.6 * u];
      g.strokeRect(bx, by, 9.4 * u, 5 * u);
      g.fillRect(bx + 9.4 * u, by + 1.6 * u, 1.1 * u, 1.8 * u);
      for (let i = 0; i < 3; i++) g.fillRect(bx + (1.1 + i * 2.7) * u, by + 1.1 * u, 2 * u, 2.8 * u);
      plain(g);
    },
  },
  heartlace: { label: "하트 레이스", draw: (g, w, h, _, c) => band(g, h, lace(w, short(w, h) * 0.18, c, "heart")) },
  flowerlace: { label: "꽃 레이스", draw: (g, w, h, _, c) => band(g, h, lace(w, short(w, h) * 0.135, c, "flower")) },
  doily: {
    label: "도일리",
    draw: async (g, w, h, k, c) => {
      const u = short(w, h);
      const [layer, l] = makeCanvas(w, h);
      await cloth(l, "quilt", w, h, k);
      l.globalCompositeOperation = "destination-out";
      l.fill(new Path2D(oval(w, h, u * 0.075, u * 0.075)));
      shadow(g, u * 0.018, u * 0.005, 0.42);
      g.drawImage(layer, 0, 0);
      plain(g);
      const [d, q] = makeCanvas(w, h);
      doily(q, w, h, u * 0.085, u * 0.085, k === "white" || k === "black" ? "#FFFFFF" : k === "pink" || k === "red" ? "#FFF6F9" : "#F8FBFF", u * 0.1);
      q.globalCompositeOperation = "destination-out";
      q.fill(new Path2D(oval(w, h, u * 0.1, u * 0.1)));
      g.drawImage(d, 0, 0);
      await beads(g, oval(w, h, u * 0.1, u * 0.1), u * 0.032, k === "white" ? "#F0B9CE" : k === "black" ? "#5B5560" : c);
    },
  },
  scallop: { label: "몽글 테두리", draw: (g, w, h, _, c) => mat(g, w, h, puffy(box(w, h, short(w, h) * 0.085, short(w, h) * 0.02), short(w, h) * 0.092), (l) => wash(l, w, h, c)) },
  pearl: {
    label: "진주",
    draw: (g, w, h, _, c) => {
      const s = short(w, h) / 22;
      const white = c === "#FFFFFF";
      shadow(g, s * 0.3, s * 0.12, 0.45);
      for (const { x, y } of along(box(w, h, s * 0.95, s * 0.4), s)) {
        const gr = g.createRadialGradient(x - s * 0.15, y - s * 0.17, s * 0.03, x, y, s * 0.5);
        gr.addColorStop(0, "#FFFFFF");
        gr.addColorStop(0.45, white ? "#F6EFF5" : c);
        gr.addColorStop(0.86, white ? "#CBBECD" : c);
        gr.addColorStop(1, white ? "#E3D9E4" : c);
        g.fillStyle = gr;
        dot(g, x, y, s * 0.48);
      }
      plain(g);
      g.fillStyle = "rgba(255,255,255,0.92)";
      for (const { x, y } of along(box(w, h, s * 0.95, s * 0.4), s)) dot(g, x - s * 0.15, y - s * 0.17, s * 0.09);
    },
  },
  cubic: {
    label: "큐빅",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      await mat(g, w, h, box(w, h, u * 0.07, 0), (l) => cloth(l, "glitter", w, h, k));
      await stones(g, box(w, h, u * 0.07, 0), u * 0.036);
      await flares(g, w, h, 4, [[0.075, 0.06, 0.24], [0.93, 0.3, 0.16], [0.9, 0.95, 0.26], [0.3, 0.95, 0.14]]);
    },
  },
  gemheart: {
    label: "큐빅 하트",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      await mat(g, w, h, bigHeart(w, h), (l) => cloth(l, "leopard", w, h, k));
      await stones(g, bigHeart(w, h), u * 0.034, 5);
      await flares(g, w, h, 2, [[0.13, 0.13, 0.2], [0.84, 0.66, 0.24], [0.5, 0.96, 0.16]]);
    },
  },
  cloud: {
    label: "구름과 별",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      const cloud = puffy(box(w, h, u * 0.19, u * 0.3), u * 0.4);
      await mat(g, w, h, cloud, (l) => {
        wash(l, w, h, SOFT[k]);
        dotted(l, w, h, u * 0.062, u * 0.0085, "rgba(255,255,255,0.85)");
        const r = rng(9);
        for (let i = 0; i < 9; i++) {
          const [x, y, s] = [r() * w, r() * h, u * (0.12 + r() * 0.16)];
          const gr = l.createRadialGradient(x, y, 0, x, y, s);
          gr.addColorStop(0, "rgba(255,255,255,0.75)");
          gr.addColorStop(1, "rgba(255,255,255,0)");
          l.fillStyle = gr;
          l.fillRect(x - s, y - s, s * 2, s * 2);
        }
      }, u * 0.035);
      g.fillStyle = "#FFFFFF";
      for (const p of along(cloud, u * 0.026)) dot(g, p.x, p.y, u * 0.0062);
      const strip = lace(w, u * 0.085, "#FFFFFF", "flower");
      band(g, h, strip);
      const star = (x: number, y: number, s: number, rot: number) =>
        Array.from({ length: 10 }, (_, i) => {
          const a = (rot * Math.PI) / 180 + (i * Math.PI) / 5 - Math.PI / 2;
          const q = i % 2 ? s * 0.45 : s;
          return `${i ? "L" : "M"}${x + Math.cos(a) * q} ${y + Math.sin(a) * q}`;
        }).join("") + "Z";
      await stones(g, star(w - u * 0.13, u * 0.2, u * 0.13, 12), u * 0.021, 3);
      await stones(g, star(u * 0.13, h - u * 0.22, u * 0.14, -10), u * 0.021, 4);
      await stones(g, star(u * 0.3, h - u * 0.095, u * 0.065, 18), u * 0.016, 6);
      g.fillStyle = "#FFFFFF";
      shadow(g, u * 0.03, 0, 0.18);
      for (const [x, y, s, r] of [[u * 0.09, u * 0.17, 0.036, -14], [w - u * 0.07, h * 0.48, 0.026, 10], [w - u * 0.12, h - u * 0.16, 0.042, 8], [u * 0.06, h * 0.52, 0.024, 0]]) g.fill(new Path2D(star(x, y, u * s, r)));
      plain(g);
    },
  },
  glow: {
    label: "빛 번짐",
    draw: async (g, w, h, k, c) => {
      const u = short(w, h);
      const tone = k === "white" ? "#FFFFFF" : k === "black" ? "#39323F" : c;
      const rgb = [1, 3, 5].map((i) => parseInt(tone.slice(i, i + 2), 16)).join(",");
      const up = g.createLinearGradient(0, h, 0, h * 0.42);
      up.addColorStop(0, `rgba(${rgb},0.96)`);
      up.addColorStop(0.35, `rgba(${rgb},0.6)`);
      up.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = up;
      g.fillRect(0, 0, w, h);
      g.lineCap = "round";
      for (const [x, y, r] of [[0.1, 1.08, 0.42], [0.92, 1.12, 0.52], [0.5, 1.2, 0.5]])
        for (let i = 9; i > 0; i--) {
          g.strokeStyle = `rgba(255,255,255,${0.05 + (9 - i) * 0.012})`;
          g.lineWidth = u * 0.008 * i;
          g.beginPath();
          g.ellipse(x * w, y * h, r * w, r * w * 0.8, 0, Math.PI, Math.PI * 2);
          g.stroke();
        }
      const r = rng(12);
      for (let i = 0; i < 110; i++) {
        const t = r() ** 1.7;
        g.fillStyle = `rgba(255,255,255,${0.45 + r() * 0.55})`;
        dot(g, r() * w, h * (0.98 - t * 0.62), u * (0.0018 + r() * 0.0055));
      }
      const m = u * 0.045;
      await mat(g, w, h, box(w, h, m, u * 0.03), (l) => wash(l, w, h, k === "black" ? "#1F1A22" : SOFT[k]), u * 0.03);
      await flares(g, w, h, 7, [[0.72, 0.7, 0.26], [0.2, 0.76, 0.18], [0.88, 0.56, 0.12], [0.42, 0.66, 0.1]]);
      await script(g, "Dreamy", w * 0.5, h - u * 0.15, u * 0.19, k === "black" || k === "white" ? "#8D8794" : DEEP[k]);
    },
  },
  leopard: {
    label: "레오파드",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      const win = box(w, h, u * 0.09, u * 0.05);
      await mat(g, w, h, win, (l) => cloth(l, "leopard", w, h, k));
      await stones(g, win, u * 0.026, 8);
    },
  },
  hibiscus: {
    label: "하와이안",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      const win = box(w, h, u * 0.075, 0);
      await mat(g, w, h, win, (l) => cloth(l, "leopard", w, h, k));
      await stones(g, win, u * 0.032, 9);
      const f = await part("flower");
      const [c, q] = makeCanvas(f.naturalWidth, f.naturalHeight);
      q.drawImage(f, 0, 0);
      if (k !== "pink") {
        q.globalCompositeOperation = k === "white" || k === "black" ? "saturation" : "hue";
        q.fillStyle = k === "white" || k === "black" ? "#909090" : DEEP[k];
        q.fillRect(0, 0, c.width, c.height);
        q.globalCompositeOperation = "destination-in";
        q.drawImage(f, 0, 0);
      }
      shadow(g, u * 0.03, u * 0.012, 0.45);
      for (const [x, y, s, r] of [[u * 0.14, u * 0.15, 0.32, -14], [w - u * 0.1, h - u * 0.25, 0.22, 30], [w - u * 0.2, h - u * 0.09, 0.16, 70]]) {
        g.save();
        g.translate(x, y);
        g.rotate((r * Math.PI) / 180);
        g.drawImage(c, (-u * s) / 2, (-u * s) / 2, u * s, u * s);
        g.restore();
      }
      plain(g);
      await flares(g, w, h, 5, [[0.93, 0.07, 0.2], [0.09, 0.9, 0.18]]);
    },
  },
  chrome: {
    label: "크롬 덩굴",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      await mat(g, w, h, box(w, h, u * 0.075, u * 0.012), (l) => cloth(l, "steel", w, h, k));
      const [corner, mid] = await Promise.all([part("corner"), part("mid")]);
      shadow(g, u * 0.012, u * 0.006, 0.55);
      const s = u * 0.31;
      const o = s * 0.5 + u * 0.006;
      sprite(g, corner, o, o, s);
      sprite(g, corner, w - o, o, s, 0, [-1, 1]);
      sprite(g, corner, o, h - o, s, 0, [1, -1]);
      sprite(g, corner, w - o, h - o, s, 0, [-1, -1]);
      const e = u * 0.055;
      sprite(g, mid, w / 2, e, u * 0.3);
      sprite(g, mid, w / 2, h - e, u * 0.3, 180);
      if (h > w * 1.1) for (const [x, r] of [[e, -90], [w - e, 90]]) sprite(g, mid, x, h / 2, u * 0.3, r);
      plain(g);
    },
  },
  ribbon: {
    label: "리본과 깅엄",
    draw: async (g, w, h, k, c) => {
      const u = short(w, h);
      const win = puffy(box(w, h, u * 0.088, u * 0.02), u * 0.066);
      await mat(g, w, h, win, (l) => {
        wash(l, w, h, "#FFFFFF");
        const s = u * 0.032;
        l.globalAlpha = 0.5;
        l.fillStyle = k === "white" ? "#CFC8D0" : c;
        for (let x = 0; x < w; x += s * 2) l.fillRect(x, 0, s, h);
        for (let y = 0; y < h; y += s * 2) l.fillRect(0, y, w, s);
        l.globalAlpha = 1;
      });
      shadow(g, u * 0.03, u * 0.014, 0.4);
      const bow = await part("bow");
      sprite(g, bow, u * 0.15, u * 0.15, u * 0.27, -16);
      plain(g);
    },
  },
  drape: {
    label: "큐빅 커튼",
    draw: async (g, w, h) => {
      const u = short(w, h);
      await stones(g, `M0 ${u * 0.05}Q${w * 0.25} ${u * 0.24} ${w * 0.5} ${u * 0.05}Q${w * 0.75} ${u * 0.24} ${w} ${u * 0.05}`, u * 0.026, 2);
      await stones(g, `M0 ${u * 0.015}Q${w * 0.25} ${u * 0.12} ${w * 0.5} ${u * 0.022}Q${w * 0.75} ${u * 0.12} ${w} ${u * 0.015}`, u * 0.018, 3);
      const drop = await part("drop");
      shadow(g, u * 0.012, u * 0.006, 0.45);
      for (const [x, s] of [[0.045, 0.07], [0.12, 0.05], [0.955, 0.07], [0.88, 0.05]]) sprite(g, drop, x * w, u * (s > 0.06 ? 0.24 : 0.22), u * s);
      plain(g);
      await flares(g, w, h, 6, [[0.25, 0.13, 0.17], [0.77, 0.15, 0.13], [0.9, 0.93, 0.22], [0.1, 0.86, 0.14]]);
    },
  },
  cream: {
    label: "생크림 케이크",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      await mat(g, w, h, box(w, h, u * 0.09, u * 0.04), (l) => wash(l, w, h, SOFT[k]));
      const c = await dyed("cream", k === "black" ? "#6A5148" : k === "white" ? "#FFFDFA" : SOFT[k], 0.09);
      const r = rng(3);
      const at = along(box(w, h, u * 0.062, u * 0.05), u * 0.104);
      shadow(g, u * 0.012, u * 0.006, 0.2);
      at.forEach((p, i) => put(g, c, p.x, p.y, u * 0.148, i * 47));
      g.shadowBlur = u * 0.004;
      for (const p of at)
        for (let i = 0; i < 3; i++) {
          g.save();
          g.translate(p.x + (r() - 0.5) * u * 0.09, p.y + (r() - 0.5) * u * 0.09);
          g.rotate(r() * 6);
          g.fillStyle = ["#FF7FA9", "#7CC4F2", "#FFD45C", "#8FDCB4", "#C3A2F2"][Math.floor(r() * 5)];
          g.beginPath();
          g.roundRect(-u * 0.011, -u * 0.0032, u * 0.022, u * 0.0064, u * 0.0032);
          g.fill();
          g.restore();
        }
      shadow(g, u * 0.02, u * 0.012, 0.4);
      const b = await part("berry");
      sprite(g, b, w - u * 0.1, u * 0.115, u * 0.165, 18);
      sprite(g, b, u * 0.1, h - u * 0.13, u * 0.185, -14);
      sprite(g, b, u * 0.235, h - u * 0.09, u * 0.135, 26);
      plain(g);
    },
  },
  berry: {
    label: "딸기우유",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      const win = `M${u * 0.09} ${h * 0.5}C${u * 0.09} ${h * 0.2} ${w * 0.2} ${u * 0.15} ${w * 0.5} ${u * 0.15}S${w - u * 0.09} ${h * 0.2} ${w - u * 0.09} ${h * 0.5}S${w * 0.8} ${h - u * 0.13} ${w * 0.5} ${h - u * 0.13}S${u * 0.09} ${h * 0.8} ${u * 0.09} ${h * 0.5}Z`;
      await mat(g, w, h, win, (l) => {
        const gr = l.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, SOFT[k]);
        gr.addColorStop(1, k === "white" ? "#F7C6D8" : k === "black" ? "#4B4450" : FRONT_COLORS[k]);
        wash(l, w, h, SOFT[k]);
        l.fillStyle = gr;
        l.fillRect(0, 0, w, h);
        // 아래로 갈수록 커지는 망점
        l.fillStyle = "rgba(255,255,255,0.75)";
        const s = u * 0.028;
        for (let y = h * 0.5, i = 0; y < h + s; y += s, i++) for (let x = i % 2 ? s / 2 : 0; x < w + s; x += s) dot(l, x, y, s * 0.42 * ((y - h * 0.5) / (h * 0.5)) ** 0.8);
      });
      // 위에서 흘러내리는 우유
      let d = `M0 0H${w}V${u * 0.07}`;
      const n = Math.round(w / (u * 0.115));
      const r = rng(8);
      for (let i = n; i > 0; i--) {
        const [x1, x0] = [(w * i) / n, (w * (i - 1)) / n];
        const m = (x0 + x1) / 2;
        const long = u * (0.075 + r() * (Math.abs(m / w - 0.5) > 0.3 ? 0.17 : 0.05));
        const e = (x1 - x0) * 0.27;
        d += `C${x1 - e * 0.5} ${u * 0.075} ${m + e} ${u * 0.08} ${m + e} ${long}A${e} ${e} 0 0 1 ${m - e} ${long}C${m - e} ${u * 0.08} ${x0 + e * 0.5} ${u * 0.075} ${x0} ${u * 0.07}`;
      }
      shadow(g, u * 0.014, u * 0.007, 0.28);
      g.fillStyle = "#FFFDFC";
      g.fill(new Path2D(`${d}Z`));
      const b = await part("berry");
      for (const [x, y, s, t] of [[u * 0.15, h - u * 0.17, 0.3, -20], [w - u * 0.13, h - u * 0.13, 0.22, 16], [w - u * 0.09, h * 0.42, 0.13, 30]]) sprite(g, b, x, y, u * s, t);
      plain(g);
      await script(g, "berry milk", w * 0.53, h - u * 0.085, u * 0.115, k === "white" || k === "black" ? "#D9406F" : DEEP[k], -3);
    },
  },
  clover: {
    label: "네잎클로버",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      const win = box(w, h, u * 0.09, u * 0.09);
      const green = k === "mint" || k === "white";
      const leaf = await dyed("clover", green ? "#8FD46A" : point(k));
      const pale = await dyed("clover", green ? "#C9EDB2" : SOFT[k]);
      await mat(g, w, h, win, (l) => {
        wash(l, w, h, green ? "#E4F6D6" : SOFT[k]);
        const r = rng(5);
        l.globalAlpha = 0.75;
        for (let i = 0; i < 34; i++) put(l, pale, r() * w, r() * h, u * (0.08 + r() * 0.1), r() * 360);
        l.globalAlpha = 1;
      });
      g.strokeStyle = "#FFFFFF";
      g.lineWidth = u * 0.006;
      g.setLineDash([u * 0.02, u * 0.014]);
      g.stroke(new Path2D(box(w, h, u * 0.07, u * 0.1)));
      g.setLineDash([]);
      shadow(g, u * 0.018, u * 0.009, 0.32);
      for (const [x, y, s, t] of [[u * 0.12, u * 0.13, 0.27, -14], [w - u * 0.07, h * 0.36, 0.16, 24], [w - u * 0.13, h - u * 0.13, 0.3, 160], [u * 0.07, h * 0.7, 0.13, 70], [w - u * 0.31, h - u * 0.07, 0.14, 40]]) put(g, leaf, x, y, u * s, t);
      // 이슬
      for (const [x, y, s] of [[0.17, 0.09, 0.013], [0.09, 0.17, 0.009]]) {
        g.fillStyle = "rgba(255,255,255,0.85)";
        dot(g, u * x, u * y, u * s);
      }
      plain(g);
      await script(g, "lucky day", u * 0.33, h - u * 0.085, u * 0.115, green ? "#3F8E35" : DEEP[k], -4);
    },
  },
  mobile: {
    label: "별 모빌",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      const win = puffy(box(w, h, u * 0.1, u * 0.03), u * 0.115);
      await mat(g, w, h, win, (l) => {
        // 마름모 천
        wash(l, w, h, SOFT[k]);
        l.fillStyle = k === "black" ? "#3B3540" : `${point(k)}66`;
        const s = u * 0.085;
        for (let y = 0, i = 0; y <= h + s; y += s, i++)
          for (let x = i % 2 ? s / 2 : 0; x <= w + s; x += s) {
            l.beginPath();
            l.moveTo(x, y - s);
            l.lineTo(x + s / 2, y);
            l.lineTo(x, y + s);
            l.lineTo(x - s / 2, y);
            l.fill();
          }
      });
      const tones = [point(k), "#C9B4F5", "#A9E8D3", "#FFE07A"];
      const tubes = await Promise.all(tones.map((t) => dyed("tube", t)));
      const hang: [number, number, number, number, number][] = [[u * 0.075, 0.27, 0.15, 0, -10], [u * 0.21, 0.13, 0.11, 3, 14], [w - u * 0.08, 0.17, 0.13, 1, 8], [w - u * 0.2, 0.09, 0.09, 2, -16], [w - u * 0.05, 0.42, 0.1, 3, 20]];
      shadow(g, u * 0.012, u * 0.006, 0.34);
      for (const [x, len, s, t, r] of hang) {
        g.fillStyle = "#FFFFFF";
        for (let y = u * 0.01; y < u * len - u * s * 0.4; y += u * 0.02) dot(g, x, y, u * 0.0062);
        put(g, tubes[t], x, u * len, u * s, r);
      }
      for (const [x, y, s, t, r] of [[u * 0.12, h - u * 0.12, 0.24, 1, -14], [u * 0.29, h - u * 0.06, 0.13, 0, 12], [w - u * 0.1, h - u * 0.17, 0.2, 2, 18], [w - u * 0.25, h - u * 0.06, 0.12, 3, -8]]) put(g, tubes[t], x, y, u * s, r);
      plain(g);
      await flares(g, w, h, 3, [[0.5, 0.05, 0.12], [0.94, 0.62, 0.16], [0.05, 0.55, 0.13]]);
    },
  },
  bubble: {
    label: "비눗방울",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      const tone = k === "white" ? "#EAF6FF" : k === "black" ? "#4B4454" : FRONT_COLORS[k];
      const rgb = [1, 3, 5].map((i) => parseInt(tone.slice(i, i + 2), 16)).join(",");
      const v = g.createRadialGradient(w / 2, h * 0.46, u * 0.36, w / 2, h / 2, Math.hypot(w, h) * 0.53);
      v.addColorStop(0, `rgba(${rgb},0)`);
      v.addColorStop(0.55, `rgba(${rgb},0.42)`);
      v.addColorStop(1, `rgba(${rgb},0.95)`);
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
      const r = rng(21);
      for (let i = 0; i < 46; i++) {
        // 얼굴이 오는 가운데는 비움
        const a = r() * Math.PI * 2;
        const far = 0.8 + r() * 0.42;
        bubble(g, w / 2 + Math.cos(a) * (w / 2) * far, h / 2 + Math.sin(a) * (h / 2) * far, u * (0.012 + r() ** 2.6 * 0.095));
      }
      for (const [x, y, s] of [[u * 0.13, h - u * 0.17, 0.125], [w - u * 0.11, u * 0.15, 0.1], [w - u * 0.17, h - u * 0.09, 0.075]]) bubble(g, x, y, u * s);
      await flares(g, w, h, 9, [[0.12, 0.1, 0.17], [0.9, 0.76, 0.2], [0.3, 0.95, 0.11]]);
    },
  },
  bunny: {
    label: "토끼 구름",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      const [c1, c2] = [SOFT[k], k === "black" ? "#37323B" : "#FFFFFF"];
      const cloud = puffy(box(w, h, u * 0.17, u * 0.12), Math.min(w, h) * (w > h ? 0.5 : 0.44));
      await mat(g, w, h, cloud, (l) => {
        wash(l, w, h, c1);
        l.globalAlpha = 0.42;
        l.fillStyle = c2;
        const s = u * 0.075;
        for (let x = 0; x < w; x += s * 2) l.fillRect(x, 0, s, h);
        for (let y = 0; y < h; y += s * 2) l.fillRect(0, y, w, s);
        l.globalAlpha = 1;
      }, u * 0.012);
      g.strokeStyle = "#FFFFFF";
      g.lineWidth = u * 0.014;
      g.stroke(new Path2D(cloud));
      shadow(g, u * 0.018, u * 0.009, 0.3);
      sprite(g, await part("bunny"), u * 0.155, h - u * 0.2, u * 0.27, -8);
      sprite(g, await part("cotton"), w - u * 0.14, u * 0.125, u * 0.24, 8);
      g.fillStyle = point(k);
      for (const [x, y, s] of [[w - u * 0.09, h - u * 0.12, 0.034], [w - u * 0.18, h - u * 0.065, 0.021], [u * 0.08, u * 0.09, 0.026]]) heart(g, x, y, u * s);
      plain(g);
    },
  },
  melody: {
    label: "피아노 악보",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      const dark = k === "white" || k === "black" ? "#211D22" : DEEP[k];
      await mat(g, w, h, box(w, h, u * 0.065, u * 0.03, u * 0.13), (l) => {
        wash(l, w, h, dark);
        dotted(l, w, h, u * 0.062, u * 0.0115, "#FFFFFF");
      });
      // 아래는 건반
      const ky = h - u * 0.145;
      const n = Math.round(w / (u * 0.062));
      const kw = w / n;
      shadow(g, u * 0.014, -u * 0.004, 0.45);
      g.fillStyle = "#FFFDFA";
      g.fillRect(0, ky, w, u * 0.145);
      plain(g);
      for (let i = 0; i < n; i++) {
        g.fillStyle = "rgba(40,20,30,0.28)";
        g.fillRect(i * kw, ky, u * 0.003, u * 0.145);
        if (![1, 2, 4, 5, 6].includes(i % 7)) continue;
        const b = g.createLinearGradient(0, ky, 0, ky + u * 0.09);
        b.addColorStop(0, "#1A171B");
        b.addColorStop(0.86, "#3A343C");
        b.addColorStop(1, "#0E0C0F");
        g.fillStyle = b;
        g.beginPath();
        g.roundRect(i * kw - kw * 0.3, ky, kw * 0.6, u * 0.088, [0, 0, u * 0.006, u * 0.006]);
        g.fill();
      }
      // 건반에서 날아오르는 오선
      const line = (t: number, o: number) => ({ x: w * (-0.04 + t * 1.08), y: ky - u * 0.07 - Math.sin(t * 3.4 + 0.5) * u * 0.1 - t * t * h * 0.34 + o * u * 0.021 * (1 - 0.35 * t) });
      shadow(g, u * 0.012, 0, 0.35);
      g.strokeStyle = k === "black" ? "#F6EFF3" : point(k);
      g.lineWidth = u * 0.0052;
      for (let o = -2; o <= 2; o++) {
        g.beginPath();
        for (let i = 0; i <= 60; i++) {
          const p = line(i / 60, o);
          g[i ? "lineTo" : "moveTo"](p.x, p.y);
        }
        g.stroke();
      }
      [[0.12, 1, 1], [0.28, -1, 0], [0.43, 1, 1], [0.6, 0, 0], [0.74, -1, 1], [0.9, 1, 0]].forEach(([t, o, two], i) => {
        const p = line(t, o);
        note(g, p.x, p.y, u * 0.1, i % 2 ? "#FFFFFF" : k === "black" ? "#F6EFF3" : point(k), !!two, -0.12 - t * 0.35);
      });
      plain(g);
      await flares(g, w, h, 4, [[0.92, 0.42, 0.15], [0.08, 0.07, 0.16]]);
    },
  },
  dica: {
    label: "디카",
    draw: async (g, w, h, k) => {
      const u = short(w, h) / 100;
      const wide = w > h;
      const body = BODY[k];
      const ink = k === "black" ? "#CFC9D1" : k === "white" ? "#565B63" : DEEP[k];
      const [m, strip] = [4.6 * u, 25 * u];
      const win = wide ? { x: m, y: m, w: w - m - strip, h: h - m - 9 * u } : { x: m, y: m, w: w - m * 2, h: h - m - strip };
      const pane = (e: number, r: number) => {
        const p = new Path2D();
        p.roundRect(win.x - e, win.y - e, win.w + e * 2, win.h + e * 2, r);
        return p;
      };
      const [c, l] = makeCanvas(w, h);
      wash(l, w, h, body);
      // 위에서 빛을 받는 매끈한 몸체
      const sheen = l.createLinearGradient(0, 0, w * 0.35, h);
      sheen.addColorStop(0, "rgba(255,255,255,0.42)");
      sheen.addColorStop(0.3, "rgba(255,255,255,0.05)");
      sheen.addColorStop(0.72, "rgba(255,255,255,0.12)");
      sheen.addColorStop(1, "rgba(30,14,24,0.14)");
      wash(l, w, h, sheen);
      l.lineWidth = 1.1 * u;
      l.strokeStyle = "rgba(255,255,255,0.6)";
      l.strokeRect(0.5 * u, 0.5 * u, w - u, h - u);
      // 액정 둘레
      l.lineWidth = 0.6 * u;
      l.strokeStyle = "rgba(255,255,255,0.7)";
      l.stroke(pane(1.9 * u, 3 * u));
      l.fillStyle = "#121014";
      l.fill(pane(1.6 * u, 2.8 * u));
      l.globalCompositeOperation = "destination-out";
      l.fill(pane(0, 1.4 * u));
      l.globalCompositeOperation = "source-over";
      const [key, dial] = await Promise.all([part("key"), part("dial")]);
      const spots = wide ? [0.13, 0.31, 0.49].map((v) => [w - strip / 2 + 0.9 * u, h * v]) : [40, 26, 12].map((v) => [w - v * u, h - strip / 2 + 0.6 * u]);
      const d = wide ? [w - strip / 2 + 0.9 * u, h * 0.775] : [16.5 * u, h - strip / 2 + 0.6 * u];
      for (const [x, y] of spots) sprite(l, key, x, y, 18.5 * u);
      sprite(l, dial, d[0], d[1], (wide ? 23 : 26) * u);
      // 새긴 표시: 하트 · 재생 · 꽃
      for (const [dy, color] of [[0.3 * u, "rgba(255,255,255,0.55)"], [0, ink]] as [number, string][]) {
        l.fillStyle = color;
        heart(l, spots[0][0], spots[0][1] + dy, 1.75 * u);
        const [px, py] = [spots[1][0], spots[1][1] + dy];
        l.beginPath();
        l.moveTo(px - 1.3 * u, py - 1.8 * u);
        l.lineTo(px + 2 * u, py);
        l.lineTo(px - 1.3 * u, py + 1.8 * u);
        l.fill();
        for (let i = 0; i < 5; i++) dot(l, spots[2][0] + Math.cos(i * 1.2566 - 1.57) * 1.35 * u, spots[2][1] + dy + Math.sin(i * 1.2566 - 1.57) * 1.35 * u, 0.92 * u);
        for (let i = 0; i < 4; i++) dot(l, d[0] + Math.cos(i * 1.5708) * (wide ? 7.4 : 8.35) * u, d[1] + dy + Math.sin(i * 1.5708) * (wide ? 7.4 : 8.35) * u, 0.5 * u);
        await words(l, "Pairy", wide ? m + 0.6 * u : 31.5 * u, wide ? h - 5.2 * u + dy : h - strip / 2 + 0.6 * u + dy, wide ? 5 * u : 7 * u, "Serif", color);
      }
      shadow(g, 1.6 * u, 0.4 * u, 0.4);
      g.drawImage(c, 0, 0);
      // 고리에 건 스트랩
      shadow(g, 1.4 * u, 0.9 * u, 0.35);
      const strap = await part("strap");
      sprite(g, strap, wide ? 11 * u : w - 11.5 * u, 19 * u, 17 * u, wide ? 5 : -5);
      plain(g);
    },
  },
  garden: {
    label: "장미 정원",
    draw: async (g, w, h, k) => {
      const u = short(w, h) / 100;
      const iron = k === "black" ? "#26232A" : "#FFFFFF";
      const [petal, deep] = [k === "white" ? "#FBE4EA" : k === "black" ? "#F4F0F2" : SOFT[k], k === "white" ? "#E9A9BD" : k === "black" ? "#B7AEB6" : point(k)];
      const [c, l] = makeCanvas(w, h);
      l.strokeStyle = l.fillStyle = iron;
      l.lineCap = l.lineJoin = "round";
      const line = (d: string, t: number) => {
        l.lineWidth = t * u;
        l.stroke(new Path2D(d));
      };
      const [a, b] = [4 * u, 9.5 * u]; // 바깥 · 안쪽 기둥
      const rise = Math.min(h * 0.3, 34 * u);
      // 철제 아치: 두 줄 기둥과 둥근 지붕
      for (const [x, y] of [[a, 5 * u], [b, 10.5 * u]]) line(`M${x} ${h}V${rise + 5 * u}C${x} ${y + 6 * u} ${w * 0.28} ${y} ${w / 2} ${y}S${w - x} ${y + 6 * u} ${w - x} ${rise + 5 * u}V${h}`, 1.05);
      // 말린 장식 하나: 시작점에서 안으로 감김
      const curl = (x: number, y: number, r: number, turn: number, dir: 1 | -1, t = 0.8) => {
        l.lineWidth = t * u;
        l.beginPath();
        for (let i = 0; i <= 44; i++) {
          const p = i / 44;
          const q = r * (1 - p * 0.86);
          const an = turn + dir * p * Math.PI * 2.7;
          l.lineTo(x + Math.cos(an) * q, y + Math.sin(an) * q);
        }
        l.stroke();
        dot(l, x, y, 0.75 * u);
      };
      const mid = (a + b) / 2;
      const gate = h - 19 * u;
      for (let y = gate - 6 * u, i = 0; y > rise + 8 * u; y -= 9 * u, i++) for (const s of [-1, 1]) curl(s < 0 ? mid : w - mid, y, 2.4 * u, i % 2 ? 1.57 : -1.57, (i % 2 ? s : -s) as 1 | -1, 0.6);
      // 낮은 울타리
      line(`M${b} ${gate}H${w - b}M${b} ${h - 2.4 * u}H${w - b}`, 0.95);
      const n = Math.max(3, Math.round((w - b * 2) / (21 * u)));
      const step = (w - b * 2) / n;
      for (let i = 0; i <= n; i++) {
        const x = b + step * i;
        if (i && i < n) {
          line(`M${x} ${h}V${gate - 4.5 * u}`, 0.95);
          l.beginPath();
          l.ellipse(x, gate - 6 * u, 1 * u, 1.9 * u, 0, 0, 7);
          l.fill();
        }
        if (i === n) break;
        const o = x + step / 2;
        for (const s of [-1, 1]) {
          curl(o + s * step * 0.21, gate + 6 * u, step * 0.19, s < 0 ? 0 : Math.PI, s as 1 | -1, 0.75);
          line(`M${o + s * step * 0.02} ${gate + 6 * u}C${o + s * step * 0.02} ${h - 8 * u} ${o + s * step * 0.34} ${h - 9 * u} ${o + s * step * 0.36} ${h - 3 * u}`, 0.75);
        }
        dot(l, o, gate + 1.6 * u, 0.9 * u);
      }
      shadow(g, 1.3 * u, 0.5 * u, 0.45);
      g.drawImage(c, 0, 0);
      plain(g);
      // 덩굴장미: 왼쪽 기둥을 타고 오르고 오른쪽 어깨에 한 무더기
      const r = rng(23);
      const vine = (d: string, gap: number) => {
        g.strokeStyle = "#7E9B72";
        g.lineWidth = 0.7 * u;
        g.stroke(new Path2D(d));
        for (const p of along(d, gap)) leaf(g, p.x + (r() - 0.5) * 4 * u, p.y + (r() - 0.5) * 3 * u, (3.4 + r() * 2.2) * u, r() * 6.28);
      };
      shadow(g, 1 * u, 0.4 * u, 0.3);
      vine(`M${b} ${h - 6 * u}C${-2 * u} ${h * 0.82} ${13 * u} ${h * 0.7} ${mid} ${h * 0.56}S${9 * u} ${h * 0.44} ${mid} ${h * 0.38}`, 5 * u);
      vine(`M${w * 0.6} ${7 * u}C${w * 0.75} ${4 * u} ${w * 0.9} ${10 * u} ${w - 5 * u} ${rise + 13 * u}`, 4.6 * u);
      const list: [number, number, number][] = [
        [b + 3 * u, h - 11 * u, 9.5], [b + 15 * u, h - 6.5 * u, 6.6], [4.5 * u, h - 25 * u, 6.4], [9.5 * u, h * 0.66, 4.8], [5.4 * u, h * 0.5, 3.8], [7.6 * u, h * 0.39, 2.8],
        [w - 12 * u, 13.5 * u, 8.6], [w - 25 * u, 8 * u, 5.8], [w - 5.4 * u, 26 * u, 5.4], [w * 0.62, 7 * u, 3.6], [w - 5.5 * u, 37 * u, 3.4],
      ];
      for (const [x, y, s] of list) rose(g, x, y, s * u, petal, deep, r() * 6.28);
      plain(g);
    },
  },
  pearlveil: {
    label: "진주 커튼",
    draw: async (g, w, h, k) => {
      const u = short(w, h) / 100;
      const tint = k === "white" || k === "black" ? "#FBF7F8" : SOFT[k];
      // 위에서 늘어뜨린 진주 줄
      const n = w > h ? 4 : 3;
      const step = w / n;
      const drop = (y: number, sag: number) => `M0 ${y}${Array.from({ length: n }, (_, i) => `Q${step * (i + 0.5)} ${y + sag * 2} ${step * (i + 1)} ${y}`).join("")}`;
      const pearl = (x: number, y: number, r: number) => {
        const a = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
        const [lo, md] = k === "black" ? ["#1A181C", "#4A464E"] : ["#D8BEC8", tint];
        a.addColorStop(0, "#FFFFFF");
        a.addColorStop(0.32, md);
        a.addColorStop(0.82, lo);
        a.addColorStop(1, k === "black" ? "#5D5862" : "#E9DCE1");
        g.fillStyle = a;
        dot(g, x, y, r);
      };
      shadow(g, 1 * u, 0.7 * u, 0.4);
      // 양옆으로 길이가 다르게 늘어진 줄 (가운데 얼굴은 비워 둠)
      const strands: [number, number][] = [[2.2, 0.8], [6.6, 0.55], [11, 0.34], [15.4, 0.2]];
      for (const s of [-1, 1])
        strands.forEach(([x, len], j) => {
          const end = h * (len + (s > 0 ? -0.09 : 0) * (j % 2 ? -1 : 1));
          const cx = s < 0 ? x * u : w - x * u;
          for (let y = -2 * u, i = 0; y < end; i++) {
            const big = i % 7 === 6;
            const q = (big ? 1.5 : 0.95) * u;
            pearl(cx + Math.sin(y / (26 * u) + j) * 0.7 * u, y + q, q);
            y += q * 2;
          }
          pearl(cx + Math.sin(end / (26 * u) + j) * 0.7 * u, end + 2 * u, 2.1 * u);
        });
      for (const p of along(drop(1 * u, 6.4 * u), 2.35 * u)) pearl(p.x, p.y, 1.22 * u);
      for (const p of along(drop(1 * u, 11 * u), 3.2 * u)) pearl(p.x, p.y, 1.66 * u);
      const knot: [string, string] = k === "white" ? ["#FFFFFF", "#CDBEC5"] : k === "black" ? ["#4A464E", "#17151A"] : [SOFT[k], point(k)];
      for (let i = 0; i <= n; i++) rose(g, step * i, 2.4 * u, 5.4 * u, knot[0], knot[1], i * 2);
      plain(g);
    },
  },
  pencilbow: {
    label: "색연필 상장",
    draw: async (g, w, h, k) => {
      const u = short(w, h) / 100;
      const [c, soft, deep] = [point(k), k === "white" ? "#FBE3EC" : k === "black" ? "#DAD6DC" : SOFT[k], k === "white" ? "#D9809F" : k === "black" ? "#2B282E" : DEEP[k]];
      const paper = "#FFFDFB";
      const m = 7.5 * u;
      // 색연필로 세로줄을 칠한 종이 테두리
      await mat(g, w, h, wobble(w, h, m, u), (l) => {
        wash(l, w, h, paper);
        crayon(l, w, h, 3, 1.35, (q) => {
          q.fillStyle = soft;
          const t = 4.4 * u;
          for (let x = -h; x < w + h; x += t * 2) {
            q.beginPath();
            q.moveTo(x, 0);
            q.lineTo(x + t, 0);
            q.lineTo(x + t - h * 0.32, h);
            q.lineTo(x - h * 0.32, h);
            q.fill();
          }
        });
        crayon(l, w, h, 5, 0.4, (q) => {
          q.strokeStyle = c;
          q.lineWidth = 0.9 * u;
          q.stroke(new Path2D(wobble(w, h, m - 1.9 * u, u)));
        });
      });
      const s = 1.12 * u;
      const [x, y] = [21 * u, h - 38 * u];
      shadow(g, 1.4 * u, 0.6 * u, 0.32);
      crayon(g, w, h, 9, 1.2, (q) => {
        // 꼬리 둘
        for (const [d, color] of [[-1, c], [1, soft]] as [number, string][]) {
          q.save();
          q.translate(x, y);
          q.rotate(d * -0.2);
          q.fillStyle = color;
          q.beginPath();
          q.moveTo((d > 0 ? 0 : -9) * s, 0);
          q.lineTo((d > 0 ? 9 : 0) * s, 0);
          q.lineTo((d > 0 ? 10 : 0) * s, 30 * s);
          q.lineTo((d > 0 ? 5 : -5) * s, 26 * s);
          q.lineTo((d > 0 ? 0 : -10) * s, 30 * s);
          q.fill();
          q.restore();
        }
        // 부채꼴로 접은 주름
        const n = 18;
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * 6.2832, ((i + 1.06) / n) * 6.2832];
          const o = 15.4 * s;
          q.fillStyle = i % 2 ? c : paper;
          q.beginPath();
          q.moveTo(x + Math.cos(a) * 7 * s, y + Math.sin(a) * 7 * s);
          q.lineTo(x + Math.cos(a) * o, y + Math.sin(a) * o);
          q.quadraticCurveTo(x + Math.cos((a + b) / 2) * o * 1.1, y + Math.sin((a + b) / 2) * o * 1.1, x + Math.cos(b) * o, y + Math.sin(b) * o);
          q.lineTo(x + Math.cos(b) * 7 * s, y + Math.sin(b) * 7 * s);
          q.fill();
        }
      }, paper);
      plain(g);
      crayon(g, w, h, 12, 0.7, (q) => {
        q.fillStyle = q.strokeStyle = deep;
        q.lineWidth = 0.42 * s;
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * 6.2832;
          q.beginPath();
          q.moveTo(x + Math.cos(a) * 10.4 * s, y + Math.sin(a) * 10.4 * s);
          q.lineTo(x + Math.cos(a) * 14.6 * s, y + Math.sin(a) * 14.6 * s);
          q.stroke();
        }
        q.fillStyle = soft;
        dot(q, x, y, 10 * s);
      });
      g.fillStyle = paper;
      dot(g, x, y, 8.6 * s);
      crayon(g, w, h, 14, 0.2, (q) => {
        q.strokeStyle = deep;
        q.lineWidth = 0.5 * s;
        q.beginPath();
        q.arc(x, y, 7.6 * s, 0.1, 6.2);
        q.stroke();
      });
      const d = today();
      await words(g, `${d.m}.${d.d}`, x, y + 0.3 * s, 6 * s, "Serif", deep, "center", 13 * s);
      // 맞은편에 작은 데이지
      crayon(g, w, h, 21, 0.9, (q) => {
        daisy(q, w - 9 * u, 10 * u, 5.6 * u, c, "#F7DE8B", 0.2);
        daisy(q, w - 21 * u, 6.4 * u, 3.6 * u, paper, c, 0.6);
        daisy(q, w - 6 * u, 22 * u, 3.4 * u, paper, c, 0);
      }, paper);
    },
  },
  pencilflower: {
    label: "색연필 꽃밭",
    draw: async (g, w, h, k) => {
      const u = short(w, h) / 100;
      const [c, soft, deep] = [point(k), k === "white" ? "#FBE3EC" : k === "black" ? "#C9C4CD" : SOFT[k], k === "white" ? "#D9809F" : k === "black" ? "#2B282E" : DEEP[k]];
      await mat(g, w, h, wobble(w, h, 5.6 * u, u), (l) => {
        wash(l, w, h, "#FFFDFB");
        crayon(l, w, h, 4, 0.5, (q) => {
          q.strokeStyle = c;
          q.lineWidth = 0.8 * u;
          q.stroke(new Path2D(wobble(w, h, 3.6 * u, u)));
        });
      });
      // 아래에서 자란 꽃: 키가 들쭉날쭉하고 가운데는 낮게 비워 얼굴을 가리지 않음
      const r = rng(41);
      const green = k === "black" ? "#8D8794" : "#8DB79A";
      const n = Math.round(w / (8.2 * u));
      const stems = Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n;
        const edge = Math.abs(t - 0.5) * 2;
        return { x: t * w + (r() - 0.5) * 4 * u, y: h - (9 + 23 * edge ** 1.6 + r() * 7) * u, kind: i % 3, s: 0.85 + r() * 0.35, lean: (r() - 0.5) * 7 * u, tilt: (r() - 0.5) * 0.5 };
      });
      shadow(g, 0.9 * u, 0.3 * u, 0.22);
      crayon(g, w, h, 6, 1.45, (q) => {
        q.strokeStyle = q.fillStyle = green;
        q.lineCap = "round";
        for (const f of stems) {
          q.lineWidth = 0.95 * u;
          q.beginPath();
          q.moveTo(f.x + f.lean, h);
          q.quadraticCurveTo(f.x + f.lean * 0.2, (f.y + h) / 2, f.x, f.y);
          q.stroke();
          for (const s of [-1, 1]) {
            const y = f.y + (h - f.y) * (s > 0 ? 0.52 : 0.7);
            q.save();
            q.translate(f.x + f.lean * 0.4, y);
            q.rotate(s * 0.75);
            q.beginPath();
            q.moveTo(0, 0);
            q.quadraticCurveTo(-2.1 * u, -4 * u, 0, -7.4 * u * f.s);
            q.quadraticCurveTo(2.1 * u, -4 * u, 0, 0);
            q.fill();
            q.restore();
          }
        }
      });
      crayon(g, w, h, 8, 0.8, (q) => {
        for (const f of stems) {
          if (f.kind === 0) daisy(q, f.x, f.y, 5.4 * u * f.s, "#FFFFFF", "#F4D27A", f.tilt);
          else if (f.kind === 1) tulip(q, f.x, f.y, 5.6 * u * f.s, c, deep, f.tilt);
          else daisy(q, f.x, f.y, 4.4 * u * f.s, soft, deep, f.tilt);
        }
        // 위쪽에 날리는 꽃잎 몇 장
        q.fillStyle = c;
        for (const [x, y, a] of [[0.1, 0.07, 0.5], [0.22, 0.035, 2], [0.9, 0.05, 1.1], [0.95, 0.15, 2.6], [0.045, 0.19, 0.1]]) {
          q.beginPath();
          q.ellipse(x * w, y * h, 2.3 * u, 1.25 * u, a, 0, 7);
          q.fill();
        }
      }, "#FFFDFB");
      plain(g);
    },
  },
  desktop: {
    label: "사진 창",
    draw: async (g, w, h, k) => {
      const u = short(w, h) / 100;
      const d = today();
      const [bar, ink, accent] = [k === "black" ? "#2B292E" : "#FBFAFB", k === "black" ? "#F4F1F4" : "#2A272C", k === "white" ? "#E0347F" : k === "black" ? "#6E6873" : DEEP[k]];
      const [m, tab, r] = [5 * u, 9.4 * u, 2.4 * u];
      const [x0, y0, x1, y1] = [m, m + tab, w - m, h - m];
      const line = 0.9 * u;
      // 바탕
      await mat(g, w, h, `M${x0 + r} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${y1 - r}Q${x1} ${y1} ${x1 - r} ${y1}H${x0 + r}Q${x0} ${y1} ${x0} ${y1 - r}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}Z`, (l) => wash(l, w, h, k === "white" ? "#E9E7EA" : k === "black" ? "#131214" : SOFT[k]));
      // 창 테두리와 왼쪽 위에 솟은 이름 탭
      const tw = 41 * u;
      shadow(g, 1.6 * u, 0.5 * u, 0.2);
      g.fillStyle = bar;
      g.beginPath();
      g.moveTo(x0, y0 + 2 * u);
      g.lineTo(x0, m + r);
      g.quadraticCurveTo(x0, m, x0 + r, m);
      g.lineTo(x0 + tw - r, m);
      g.quadraticCurveTo(x0 + tw, m, x0 + tw + 1.2 * u, m + r);
      g.lineTo(x0 + tw + 3.6 * u, y0);
      g.lineTo(x1 - r, y0);
      g.quadraticCurveTo(x1, y0, x1, y0 + r);
      g.lineTo(x1, y1 - r);
      g.quadraticCurveTo(x1, y1, x1 - r, y1);
      g.lineTo(x0 + r, y1);
      g.quadraticCurveTo(x0, y1, x0, y1 - r);
      g.closePath();
      g.rect(x0 + line, y0 + line, x1 - x0 - line * 2, y1 - y0 - line * 2);
      g.fill("evenodd");
      plain(g);
      const say = async (t: string, x: number, y: number, px: number, color: string, align: CanvasTextAlign = "left") => {
        const font = `600 ${px}px "Pretendard Variable", Pretendard, sans-serif`;
        await document.fonts.load(font, t).catch(() => {});
        g.font = font;
        g.textAlign = align;
        g.textBaseline = "middle";
        g.fillStyle = color;
        g.fillText(t, x, y);
      };
      await say(`${d.m}월 ${d.d}일.jpg`, x0 + 3.4 * u, m + tab * 0.54, 4.5 * u, ink);
      // 닫기
      const [cx, cy, s] = [x0 + tw - 3.4 * u, m + tab * 0.52, 1.25 * u];
      g.strokeStyle = ink;
      g.lineWidth = 0.5 * u;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(cx - s, cy - s);
      g.lineTo(cx + s, cy + s);
      g.moveTo(cx + s, cy - s);
      g.lineTo(cx - s, cy + s);
      g.stroke();
      // 오른쪽 위: 이어진 창 두 개를 겹친 표시
      g.fillStyle = accent;
      g.fillRect(x1 - 5 * u, m + 3.4 * u, 5 * u, 3.2 * u);
    },
  },
  flip: {
    label: "폴더폰 화면",
    draw: async (g, w, h, k) => {
      const u = short(w, h) / 100;
      const [c, deep] = [k === "white" ? "#F4F1F4" : k === "black" ? "#2A262C" : FRONT_COLORS[k], k === "white" ? "#8B838D" : DEEP[k]];
      const m = 4.5 * u;
      // 매끈한 플라스틱 테
      await mat(g, w, h, box(w, h, m, 3 * u), (l) => {
        const p = l.createLinearGradient(0, 0, w, h);
        p.addColorStop(0, "#FFFFFF");
        p.addColorStop(0.18, c);
        p.addColorStop(0.62, c);
        p.addColorStop(1, deep);
        l.fillStyle = p;
        l.fillRect(0, 0, w, h);
        l.strokeStyle = "rgba(255,255,255,0.75)";
        l.lineWidth = 0.7 * u;
        l.stroke(new Path2D(box(w, h, 1.6 * u, 4 * u)));
      });
      const bar = (y: number) => {
        const b = g.createLinearGradient(0, y, 0, y + 9 * u);
        b.addColorStop(0, "rgba(255,255,255,0.88)");
        b.addColorStop(0.48, "rgba(255,255,255,0.62)");
        b.addColorStop(0.5, "rgba(255,255,255,0.4)");
        b.addColorStop(1, "rgba(255,255,255,0.66)");
        g.fillStyle = b;
        g.fillRect(m, y, w - m * 2, 9 * u);
      };
      bar(m);
      bar(h - m - 9 * u);
      const ink = k === "white" || k === "black" ? "#2B2228" : deep;
      const y = m + 4.6 * u;
      g.fillStyle = ink;
      for (let i = 0; i < 4; i++) g.fillRect(m + (4 + i * 2.2) * u, y + (2 - i) * u, 1.5 * u, (1 + i) * u);
      await words(g, "PAIRY", m + 14.6 * u, y + 0.2 * u, 5.4 * u, "Pixel", ink);
      await words(g, "PM 11:11", w - m - 14 * u, y + 0.2 * u, 5.4 * u, "Pixel", ink, "right");
      g.strokeStyle = ink;
      g.lineWidth = 0.7 * u;
      g.strokeRect(w - m - 11.6 * u, y - 2.2 * u, 7.6 * u, 4.4 * u);
      g.fillRect(w - m - 4 * u, y - 1 * u, 0.9 * u, 2 * u);
      for (let i = 0; i < 3; i++) g.fillRect(w - m - (10.8 - i * 2.2) * u, y - 1.4 * u, 1.7 * u, 2.8 * u);
      const by = h - m - 4.3 * u;
      await words(g, "메뉴", m + 4 * u, by, 5.4 * u, "Pixel", ink);
      await words(g, "대기화면", w - m - 4 * u, by, 5.4 * u, "Pixel", ink, "right");
      g.fillStyle = ink;
      heart(g, w / 2, by, 2.1 * u);
      // 날짜 위젯
      const d = today();
      shadow(g, 1.4 * u, 0.4 * u, 0.55);
      await words(g, `${d.m}.${String(d.d).padStart(2, "0")}`, m + 5 * u, h - m - 25 * u, 15 * u, "Pixel", "#FFFFFF");
      await words(g, `${["일", "월", "화", "수", "목", "금", "토"][new Date().getDay()]}요일`, m + 5.4 * u, h - m - 14.4 * u, 5.4 * u, "Pixel", "#FFFFFF");
      plain(g);
    },
  },
  magazine: {
    label: "잡지 표지",
    draw: async (g, w, h, k) => {
      const u = short(w, h) / 100;
      const c = k === "white" ? "#FFFFFF" : k === "black" ? "#17141A" : FRONT_COLORS[k];
      const ink = k === "black" ? "#17141A" : "#FFFFFF";
      const d = today();
      const top = g.createLinearGradient(0, 0, 0, h * 0.32);
      top.addColorStop(0, k === "black" ? "rgba(255,255,255,0.5)" : "rgba(20,8,16,0.34)");
      top.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = top;
      g.fillRect(0, 0, w, h * 0.32);
      const low = g.createLinearGradient(0, h, 0, h * 0.62);
      low.addColorStop(0, k === "black" ? "rgba(255,255,255,0.92)" : "rgba(20,8,16,0.5)");
      low.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = low;
      g.fillRect(0, h * 0.6, w, h * 0.4);
      // 제호
      const head = w > h ? 26 : 34; // 가로 사진은 머리가 위에 가까워서 작게
      await words(g, "Pairy", w / 2, (5 + head * 0.38) * u, head * u, "Serif", c, "center", w - 8 * u);
      await words(g, `${d.month} ${d.y}`, 5 * u, 4.2 * u, 4.2 * u, "Type", ink);
      await words(g, `no. ${String(d.d).padStart(2, "0")}`, w - 5 * u, 4.2 * u, 4.2 * u, "Type", ink, "right");
      shadow(g, 1.2 * u, 0.3 * u, k === "black" ? 0 : 0.45);
      const y = h - 34 * u;
      const season = ["Winter", "Winter", "Spring", "Spring", "Spring", "Summer", "Summer", "Summer", "Autumn", "Autumn", "Autumn", "Winter"][d.m - 1];
      await words(g, season, 5 * u, y + 11 * u, 17 * u, "Flourish", k === "black" ? "#17141A" : SOFT[k], "left", undefined, 0.022);
      g.fillStyle = ink;
      g.fillRect(5.4 * u, y + 23.4 * u, 22 * u, 0.35 * u);
      await words(g, `${d.m}월 ${d.d}일`, 5.4 * u, y + 27.4 * u, 4.4 * u, "Type", ink);
      plain(g);
      // 바코드 딱지
      const [bx, by] = [w - 27 * u, h - 20 * u];
      shadow(g, 1.4 * u, 0.6 * u, 0.3);
      g.fillStyle = "#FFFFFF";
      g.fillRect(bx, by, 22 * u, 15 * u);
      plain(g);
      const r = rng(d.y + d.m * 40 + d.d);
      g.fillStyle = "#17141A";
      for (let x = bx + 2 * u; x < bx + 19.4 * u; ) {
        const t = (0.25 + r() * 0.75) * u;
        g.fillRect(x, by + 1.8 * u, t, 8.4 * u);
        x += t + (0.3 + r() * 0.7) * u;
      }
      await words(g, `${d.y}${String(d.m).padStart(2, "0")}${String(d.d).padStart(2, "0")}`, bx + 11 * u, by + 12.6 * u, 3.4 * u, "Type", "#17141A", "center");
    },
  },
  scrap: {
    label: "찢은 공책",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      const c = point(k);
      const r = rng(17);
      const m = u * 0.085;
      // 손으로 찢은 창
      let d = "";
      let j = 0;
      const edge = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number) => {
        const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / (u * 0.012));
        for (let i = 0; i < n; i++) {
          j = j * 0.72 + (r() - 0.5) * u * 0.018;
          const t = i / n;
          d += `${d ? "L" : "M"}${x0 + (x1 - x0) * t + nx * j} ${y0 + (y1 - y0) * t + ny * j}`;
        }
      };
      const left = m * 1.35;
      edge(left, m, w - m, m, 0, 1);
      edge(w - m, m, w - m, h - m, 1, 0);
      edge(w - m, h - m, left, h - m, 0, 1);
      edge(left, h - m, left, m, 1, 0);
      const win = `${d}Z`;
      const crumple = await part("crumple");
      await mat(g, w, h, win, (l) => {
        wash(l, w, h, k === "black" ? "#2A262C" : "#FFFDF8");
        l.fillStyle = k === "black" ? "rgba(255,255,255,0.16)" : `${c}80`;
        for (let y = u * 0.05; y < h; y += u * 0.042) l.fillRect(0, y, w, u * 0.0028);
        l.fillStyle = k === "black" ? "rgba(255,255,255,0.3)" : "#F0708F99";
        l.fillRect(left * 0.72, 0, u * 0.0035, h);
        l.globalAlpha = 0.5;
        l.globalCompositeOperation = "multiply";
        drawCover(l, crumple, 0, 0, w, h);
        l.globalAlpha = 1;
      });
      // 찢긴 자리의 흰 속살
      g.strokeStyle = "rgba(255,255,255,0.95)";
      g.lineWidth = u * 0.011;
      g.lineJoin = "round";
      g.stroke(new Path2D(win));
      // 스프링 구멍
      const holes = Math.round(h / (u * 0.105));
      for (let i = 0; i < holes; i++) {
        const y = (h * (i + 0.5)) / holes;
        g.fillStyle = "#6F666C";
        dot(g, u * 0.034, y, u * 0.0145);
        g.strokeStyle = "#C9C3C8";
        g.lineWidth = u * 0.009;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(-u * 0.01, y - u * 0.007);
        g.lineTo(u * 0.034, y);
        g.stroke();
      }
      // 체크 테이프
      const tape = (x: number, y: number, len: number, rot: number) => {
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        shadow(g, u * 0.012, u * 0.005, 0.25);
        g.fillStyle = "#FFFFFF";
        g.fillRect(-len / 2, -u * 0.032, len, u * 0.064);
        plain(g);
        g.fillStyle = `${c}CC`;
        const s = u * 0.016;
        for (let i = 0; i * s < len; i++) for (let q = 0; q < 4; q++) if ((i + q) % 2) g.fillRect(-len / 2 + i * s, -u * 0.032 + q * s, Math.min(s, len - i * s), s);
        g.restore();
      };
      tape(w - u * 0.12, u * 0.09, u * 0.3, 0.62);
      tape(u * 0.2, h - u * 0.075, u * 0.27, 0.12);
      await words(g, "my favorite day", w - u * 0.06, h - u * 0.043, u * 0.08, "Flourish", k === "white" || k === "black" ? "#E0347F" : DEEP[k], "right", undefined, 0.022);
    },
  },
  stamp: {
    label: "우표",
    draw: async (g, w, h, k) => {
      const u = short(w, h);
      const deep = k === "white" ? "#B03A68" : DEEP[k];
      const out = u * 0.045;
      const paper = "#FFFDF9";
      // 봉투 위에 붙은 우표: 가장자리 구멍으로 봉투가 보임
      await mat(g, w, h, box(w, h, u * 0.115, 0, u * 0.07), (l) => {
        wash(l, w, h, SOFT[k]);
        // 봉투의 빗금 띠
        l.fillStyle = point(k);
        const s = u * 0.07;
        for (let x = -h; x < w + h; x += s * 2) {
          l.beginPath();
          l.moveTo(x, 0);
          l.lineTo(x + s, 0);
          l.lineTo(x + s - h * 0.5, h);
          l.lineTo(x - h * 0.5, h);
          l.fill();
        }
        const [c, q] = makeCanvas(w, h);
        q.fillStyle = paper;
        q.fillRect(out, out, w - out * 2, h - out * 2);
        q.globalCompositeOperation = "destination-out";
        const n = [Math.round((w - out * 2) / (u * 0.046)), Math.round((h - out * 2) / (u * 0.046))];
        for (let i = 0; i <= n[0]; i++) for (const y of [out, h - out]) dot(q, out + ((w - out * 2) * i) / n[0], y, u * 0.0145);
        for (let i = 0; i <= n[1]; i++) for (const x of [out, w - out]) dot(q, x, out + ((h - out * 2) * i) / n[1], u * 0.0145);
        shadow(l, u * 0.018, u * 0.006, 0.4);
        l.drawImage(c, 0, 0);
        plain(l);
      });
      const ink = deep;
      await words(g, "Pairy Post", u * 0.12, h - u * 0.123, u * 0.085, "Flourish", ink, "left", undefined, 0.02);
      const d = today();
      await words(g, String(d.y), w - u * 0.12, h - u * 0.122, u * 0.05, "Serif", ink, "right");
      // 소인
      g.save();
      g.translate(w - u * 0.21, h - u * 0.31); // 얼굴에 걸리지 않게 아래로
      g.rotate(-0.24);
      g.globalAlpha = 0.86;
      g.strokeStyle = "#FFFFFF";
      g.lineWidth = u * 0.008;
      for (const r of [0.115, 0.078]) {
        g.beginPath();
        g.arc(0, 0, u * r, 0, 7);
        g.stroke();
      }
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        for (let x = 0; x <= 20; x++) g[x ? "lineTo" : "moveTo"](-u * (0.125 + x * 0.0145), u * (-0.05 + i * 0.033) + Math.sin(x * 0.9) * u * 0.007);
        g.stroke();
      }
      await words(g, `${d.m}.${d.d}`, 0, u * 0.002, u * 0.056, "Type", "#FFFFFF", "center");
      g.restore();
    },
  },
  neon: {
    label: "네온 테두리",
    draw: (g, w, h, _, c) => {
      const u = short(w, h);
      strokeInk(g, box(w, h, u * 0.05, u * 0.07), u * 0.012, "neon", c === "#FFFFFF" ? "#FF7FB8" : c);
    },
  },
} satisfies Record<string, Front>;
export type FrontId = keyof typeof FRONTS;
export const FRONT_IDS = Object.keys(FRONTS) as FrontId[];
/** 고르는 화면에서 나누는 묶음. 여기 없는 프레임은 시험에서 잡힘 */
export const FRONT_GROUPS: { id: string; label: string; items: FrontId[] }[] = [
  { id: "basic", label: "기본", items: ["none", "line", "border", "round", "instant", "arch", "film", "finder"] },
  { id: "story", label: "콘셉트", items: ["dica", "desktop", "flip", "magazine", "stamp", "scrap", "melody"] },
  { id: "sweet", label: "달콤", items: ["garden", "pearlveil", "pencilbow", "pencilflower", "cream", "berry", "clover", "bunny", "mobile", "bubble", "cloud", "glow"] },
  { id: "lace", label: "레이스", items: ["heartlace", "flowerlace", "doily", "scallop", "ribbon"] },
  { id: "gem", label: "큐빅", items: ["cubic", "gemheart", "leopard", "hibiscus", "chrome", "drape", "pearl", "neon"] },
];

/** r 자리에 프레임을 그림. 조각 그림을 못 불러오면(오프라인) 그 프레임만 빠짐 */
export async function drawFront(g: G, id: FrontId, color: FrontColor, r: Rect) {
  if (id === "none") return;
  const [layer, l] = makeCanvas(r.w, r.h);
  try {
    await (FRONTS[id] as Front).draw(l, r.w, r.h, color, FRONT_COLORS[color]);
  } catch {
    clear(l, r.w, r.h);
  }
  g.drawImage(layer, r.x, r.y);
}

const thumbs = new Map<string, Promise<string>>();
/** 고르기 버튼에 쓰는 작은 그림. 가운데는 비어 있음 */
export function frontThumb(id: FrontId, color: FrontColor, aspect = 3 / 4) {
  const key = `${id}-${color}-${aspect > 1 ? "w" : "t"}`;
  if (!thumbs.has(key))
    thumbs.set(
      key,
      (async () => {
        const [w, h] = aspect > 1 ? [220, 165] : [165, 220];
        const [c, g] = makeCanvas(w, h);
        await drawFront(g, id, color, { x: 0, y: 0, w, h });
        return c.toDataURL();
      })(),
    );
  return thumbs.get(key)!;
}
