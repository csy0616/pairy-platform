// 앞 프레임: 오려 낸 사람보다 앞에 덮는 장식 (레이스 · 진주 · 네온). 전부 canvas 로 직접 그림

import { makeCanvas } from "@/lib/image";
import { strokeInk } from "./ink";
import type { Rect } from "./layout";

type G = CanvasRenderingContext2D;
export const FRONT_COLORS = { white: "#FFFFFF", pink: "#FF9CC8", red: "#F0527E", lavender: "#C3B0F2", mint: "#A5E6D6", black: "#1F1A22" } as const;
export type FrontColor = keyof typeof FRONT_COLORS;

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

function band(g: G, r: Rect, piece: HTMLCanvasElement) {
  g.drawImage(piece, r.x, r.y);
  g.save();
  g.translate(r.x, r.y + r.h);
  g.scale(1, -1);
  g.drawImage(piece, 0, 0);
  g.restore();
}

export const FRONTS = {
  none: { label: "없음", draw: () => {} },
  heartlace: { label: "하트 레이스", draw: (g: G, r: Rect, c: string) => band(g, r, lace(r.w, r.h * 0.135, c, "heart")) },
  flowerlace: { label: "꽃 레이스", draw: (g: G, r: Rect, c: string) => band(g, r, lace(r.w, r.h * 0.1, c, "flower")) },
  scallop: {
    label: "몽글 테두리",
    draw: (g: G, r: Rect, c: string) => {
      const [layer, l] = makeCanvas(r.w, r.h);
      l.fillStyle = c;
      l.fillRect(0, 0, r.w, r.h);
      l.globalCompositeOperation = "destination-out";
      const s = r.w / 13;
      const m = s * 0.72;
      l.fillRect(m, m, r.w - m * 2, r.h - m * 2);
      const nx = Math.round((r.w - m * 2) / s);
      const ny = Math.round((r.h - m * 2) / s);
      l.globalCompositeOperation = "source-over";
      for (let i = 0; i <= nx; i++) for (const y of [m, r.h - m]) dot(l, m + ((r.w - m * 2) * i) / nx, y, s * 0.5);
      for (let i = 0; i <= ny; i++) for (const x of [m, r.w - m]) dot(l, x, m + ((r.h - m * 2) * i) / ny, s * 0.5);
      g.drawImage(layer, r.x, r.y);
    },
  },
  pearl: {
    label: "진주",
    draw: (g: G, r: Rect, c: string) => {
      const s = r.w / 24;
      const m = s * 0.9;
      const nx = Math.round((r.w - m * 2) / s);
      const ny = Math.round((r.h - m * 2) / s);
      const pearl = (x: number, y: number) => {
        const gr = g.createRadialGradient(x - s * 0.15, y - s * 0.17, s * 0.03, x, y, s * 0.5);
        gr.addColorStop(0, "#FFFFFF");
        gr.addColorStop(0.45, c === "#FFFFFF" ? "#F6EFF5" : c);
        gr.addColorStop(1, c === "#FFFFFF" ? "#C9BBCB" : c);
        g.fillStyle = gr;
        dot(g, x, y, s * 0.48);
        g.fillStyle = "rgba(255,255,255,0.9)";
        dot(g, x - s * 0.15, y - s * 0.17, s * 0.09);
      };
      for (let i = 0; i <= nx; i++) for (const y of [m, r.h - m]) pearl(r.x + m + ((r.w - m * 2) * i) / nx, r.y + y);
      for (let i = 1; i < ny; i++) for (const x of [m, r.w - m]) pearl(r.x + x, r.y + m + ((r.h - m * 2) * i) / ny);
    },
  },
  neon: {
    label: "네온 테두리",
    draw: (g: G, r: Rect, c: string) => {
      const m = r.w * 0.05;
      const [x1, y1, x2, y2] = [r.x + m, r.y + m, r.x + r.w - m, r.y + r.h - m];
      const k = r.w * 0.07;
      strokeInk(g, `M${x1 + k} ${y1}H${x2 - k}Q${x2} ${y1} ${x2} ${y1 + k}V${y2 - k}Q${x2} ${y2} ${x2 - k} ${y2}H${x1 + k}Q${x1} ${y2} ${x1} ${y2 - k}V${y1 + k}Q${x1} ${y1} ${x1 + k} ${y1}`, r.w * 0.012, "neon", c === "#FFFFFF" ? "#FF7FB8" : c);
    },
  },
} satisfies Record<string, { label: string; draw: (g: G, r: Rect, color: string) => void }>;
export type FrontId = keyof typeof FRONTS;
export const FRONT_IDS = Object.keys(FRONTS) as FrontId[];

export function drawFront(g: G, id: FrontId, color: FrontColor, r: Rect) {
  g.save();
  FRONTS[id].draw(g, r, FRONT_COLORS[color]);
  g.restore();
}

const thumbs = new Map<string, string>();
export function frontThumb(id: FrontId, color: FrontColor) {
  if (typeof document === "undefined") return "";
  const key = `${id}-${color}`;
  if (!thumbs.has(key)) {
    const [c, g] = makeCanvas(150, 200);
    g.fillStyle = "#E9A9C6";
    g.fillRect(0, 0, 150, 200);
    drawFront(g, id, color, { x: 0, y: 0, w: 150, h: 200 });
    thumbs.set(key, c.toDataURL());
  }
  return thumbs.get(key)!;
}
