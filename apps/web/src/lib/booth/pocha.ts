"use client";

// 포카(55×85mm) · 학생증 카드(85×55mm) 이미지 만들기. 디자인은 전부 여기서 직접 그림

import { drawCover, loadImage, makeCanvas } from "@/lib/image";
import { qrDataUrl } from "@/lib/share";
import { drawPattern, pattern, type PatternId } from "./patterns";

const FONT = `"Pretendard Variable", Pretendard, sans-serif`;
const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
/** 폭에 맞을 때까지 글자를 줄임 */
function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, px: number, weight = 800) {
  let s = px;
  do g.font = `${weight} ${s}px ${FONT}`;
  while (g.measureText(text).width > max && (s -= 2) > 14);
  g.fillText(text, x, y);
}

// ---------- 포카 ----------
export const POCHA = { w: 1100, h: 1700 };
export type PochaInput = { photo: CanvasImageSource & { width: number; height: number }; frame: PatternId; name: string; line: string; holo: boolean };

export async function pochaFront({ photo, frame, name, line, holo }: PochaInput) {
  const { w, h } = POCHA;
  const [c, g] = makeCanvas(w, h);
  await document.fonts.ready;
  await drawPattern(g, frame, w, h);
  const m = 74;
  const ph = h - m - 214;
  g.save();
  box(g, m, m, w - m * 2, ph, 30);
  g.clip();
  drawCover(g, photo, m, m, w - m * 2, ph);
  if (holo) {
    // 홀로 코팅: 비스듬한 무지갯빛 띠 + 잔 반짝이
    g.globalCompositeOperation = "soft-light";
    const gr = g.createLinearGradient(0, 0, w, h);
    ["#FF9AD5", "#B9A6FF", "#8FE3FF", "#FFF3A8", "#FF9AD5", "#B9A6FF"].forEach((k, i) => gr.addColorStop(i / 5, k));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "screen";
    for (let i = -2; i < 8; i++) {
      const x = i * 210;
      const s = g.createLinearGradient(x, 0, x + 150, 60);
      s.addColorStop(0, "rgba(255,255,255,0)");
      s.addColorStop(0.5, "rgba(255,255,255,0.16)");
      s.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = s;
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 150, h);
      g.lineTo(x + 650, 0);
      g.lineTo(x + 500, 0);
      g.fill();
    }
  }
  g.restore();
  const plate = { x: m, y: m + ph + 28, w: w - m * 2, h: 130 };
  g.fillStyle = "rgba(255,255,255,0.86)";
  box(g, plate.x, plate.y, plate.w, plate.h, 65);
  g.fill();
  g.fillStyle = pattern(frame).ink === "#FFFFFF" ? "#1F1A22" : pattern(frame).ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  fitText(g, name || " ", w / 2, plate.y + (line ? 46 : 66), plate.w - 90, 54);
  if (line) fitText(g, line, w / 2, plate.y + 94, plate.w - 90, 29, 600);
  return c;
}

export async function pochaBack(frame: PatternId, url: string, name: string, code: string) {
  const { w, h } = POCHA;
  const [c, g] = makeCanvas(w, h);
  await document.fonts.ready;
  await drawPattern(g, frame, w, h);
  g.fillStyle = "rgba(255,255,255,0.94)";
  box(g, 110, 330, w - 220, 1040, 60);
  g.fill();
  g.drawImage(await loadImage(await qrDataUrl(url, 640)), (w - 640) / 2, 420, 640, 640);
  g.fillStyle = "#1F1A22";
  g.textAlign = "center";
  g.textBaseline = "middle";
  fitText(g, name, w / 2, 1160, w - 320, 68);
  g.font = `700 40px ${FONT}`;
  g.fillStyle = "#6B6170";
  g.fillText(`친구 번호 ${code}`, w / 2, 1250);
  return c;
}

// ---------- 학생증 카드 (꾸미기용) ----------
export const ID_CARD = { w: 1200, h: 772 };
export const CARD_DESIGNS = {
  pearl: "진주 큐빅",
  ribbon: "체크 리본",
  angel: "엔젤 레이스",
  blacklace: "블랙 레이스",
  darkcheck: "다크 체크",
  silver: "실버 라인",
  schoolA: "학교 · 가로띠",
  schoolB: "학교 · 세로띠",
} as const;
export type CardDesign = keyof typeof CARD_DESIGNS;

export const CARD_COLORS = {
  pink: { label: "핑크", hue: 338 },
  mint: { label: "민트", hue: 160 },
  sky: { label: "하늘", hue: 206 },
  green: { label: "그린", hue: 105 },
  yellow: { label: "노랑", hue: 48 },
  purple: { label: "보라", hue: 265 },
  peach: { label: "피치", hue: 20 },
  navy: { label: "네이비", hue: 222 },
  white: { label: "화이트", hue: null },
  black: { label: "블랙", hue: null },
} as const;
export type CardColor = keyof typeof CARD_COLORS;

function palette(color: CardColor, dark: boolean) {
  if (color === "white") return { base: "#FFFFFF", soft: "#F1EEF2", mid: "#D9D3DC", deep: "#8C8490", ink: "#2A2328" };
  if (color === "black") return { base: "#242127", soft: "#34303A", mid: "#5A5462", deep: "#141216", ink: "#FFFFFF" };
  const h = CARD_COLORS[color].hue;
  const s = color === "navy" ? 55 : 70;
  if (dark) return { base: `hsl(${h} ${s * 0.45}% 20%)`, soft: `hsl(${h} ${s * 0.4}% 27%)`, mid: `hsl(${h} ${s * 0.5}% 45%)`, deep: `hsl(${h} ${s * 0.5}% 12%)`, ink: "#FFFFFF" };
  return { base: `hsl(${h} ${s}% 95%)`, soft: `hsl(${h} ${s}% 89%)`, mid: `hsl(${h} ${s}% 76%)`, deep: `hsl(${h} ${s * 0.8}% ${color === "navy" ? 32 : 52}%)`, ink: "#2A2328" };
}

export type IdCardInput = {
  design: CardDesign;
  color: CardColor;
  photo: (CanvasImageSource & { width: number; height: number }) | null;
  name: string;
  second: string;
  school: string;
};
export const isSchool = (d: CardDesign) => d === "schoolA" || d === "schoolB";

export async function idCard({ design, color, photo, name, second, school }: IdCardInput) {
  const { w, h } = ID_CARD;
  const [c, g] = makeCanvas(w, h);
  await document.fonts.ready;
  const dark = design === "blacklace" || design === "darkcheck";
  const p = palette(color, dark);
  g.fillStyle = "#FFFFFF"; // JPEG 는 투명이 없어서 둥근 모서리 바깥을 흰색으로
  g.fillRect(0, 0, w, h);
  g.save();
  box(g, 0, 0, w, h, 44);
  g.clip();
  g.fillStyle = p.base;
  g.fillRect(0, 0, w, h);

  const around = (n: number, inset: number, fn: (x: number, y: number, a: number) => void) => {
    const W = w - inset * 2;
    const H = h - inset * 2;
    const total = (W + H) * 2;
    for (let i = 0; i < n; i++) {
      let d = (i / n) * total;
      if (d < W) fn(inset + d, inset, 0);
      else if ((d -= W) < H) fn(w - inset, inset + d, Math.PI / 2);
      else if ((d -= H) < W) fn(w - inset - d, h - inset, Math.PI);
      else fn(inset, h - inset - (d - W), -Math.PI / 2);
    }
  };
  const dot = (x: number, y: number, r: number, fill: string | CanvasGradient) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  const check = (step: number) => {
    g.fillStyle = p.mid;
    g.globalAlpha = 0.45;
    for (let x = 0; x < w; x += step * 2) g.fillRect(x, 0, step, h);
    for (let y = 0; y < h; y += step * 2) g.fillRect(0, y, w, step);
    g.globalAlpha = 1;
  };
  const panel = (inset: number, r: number) => {
    g.fillStyle = dark ? p.base : color === "black" ? p.soft : "#FFFFFF";
    box(g, inset, inset, w - inset * 2, h - inset * 2, r);
    g.fill();
  };
  const bow = (x: number, y: number, s: number) => {
    g.fillStyle = p.deep;
    for (const k of [-1, 1]) {
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x + k * s * 0.4, y - s * 0.8, x + k * s * 1.3, y - s * 0.7, x + k * s * 1.2, y);
      g.bezierCurveTo(x + k * s * 1.3, y + s * 0.6, x + k * s * 0.4, y + s * 0.6, x, y);
      g.fill();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + k * s * 0.75, y + s * 1.3);
      g.lineTo(x + k * s * 0.32, y + s * 1.12);
      g.closePath();
      g.fill();
    }
    dot(x, y, s * 0.2, p.mid);
  };

  if (design === "pearl") {
    panel(58, 26);
    around(78, 29, (x, y) => {
      const gr = g.createRadialGradient(x - 5, y - 6, 1, x, y, 17);
      gr.addColorStop(0, "#FFFFFF");
      gr.addColorStop(0.5, p.soft);
      gr.addColorStop(1, p.mid);
      dot(x, y, 16, gr);
    });
  } else if (design === "ribbon") {
    check(40);
    panel(62, 34);
    bow(w - 110, 104, 58);
  } else if (design === "angel" || design === "blacklace") {
    g.fillStyle = p.soft;
    g.fillRect(0, 0, w, h);
    around(56, 52, (x, y) => dot(x, y, 34, p.base));
    around(56, 52, (x, y) => dot(x, y, 9, p.mid));
    panel(60, 20);
    if (design === "angel") {
      g.fillStyle = p.soft;
      for (const k of [-1, 1])
        for (let i = 0; i < 4; i++) {
          g.beginPath();
          g.ellipse(w - 170 + k * (34 + i * 17), 136 + i * 13, 46 - i * 6, 15, k * (-0.5 + i * 0.16), 0, Math.PI * 2);
          g.fill();
        }
      dot(w - 170, 146, 15, p.mid);
    } else bow(w - 120, 116, 46);
  } else if (design === "darkcheck") {
    check(52);
    panel(56, 18);
    g.strokeStyle = p.mid;
    g.lineWidth = 3;
    box(g, 70, 70, w - 140, h - 140, 12);
    g.stroke();
  } else if (design === "silver") {
    const gr = g.createLinearGradient(0, 0, w, h);
    ["#FFFFFF", "#AEB4C2", "#F4F6FA", "#8D93A3", "#FFFFFF"].forEach((k, i) => gr.addColorStop(i / 4, k));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    panel(26, 26);
    g.strokeStyle = p.mid;
    g.lineWidth = 5;
    box(g, 44, 44, w - 88, h - 88, 18);
    g.stroke();
  } else {
    panel(0, 0);
    g.fillStyle = color === "white" ? "#5A5462" : p.deep;
    if (design === "schoolA") g.fillRect(0, 0, w, 150);
    else g.fillRect(0, 0, 74, h);
  }

  // 글자
  const label = color === "black" || dark ? "rgba(255,255,255,0.66)" : "#8C8489";
  const ink = color === "black" || dark ? "#FFFFFF" : p.ink;
  g.textBaseline = "middle";
  g.textAlign = "left";
  let top = 132;
  if (isSchool(design)) {
    const x = design === "schoolA" ? 64 : 130;
    g.fillStyle = design === "schoolA" ? "#FFFFFF" : ink;
    fitText(g, school || "학교 이름", x, design === "schoolA" ? 78 : 86, 700, 52);
    top = design === "schoolA" ? 204 : 160;
  }
  const win = { x: isSchool(design) && design === "schoolB" ? 130 : 110, y: top, w: 330, h: Math.min(440, h - top - 104) };
  g.save();
  box(g, win.x, win.y, win.w, win.h, 12);
  g.clip();
  g.fillStyle = "#E7E2E8";
  g.fillRect(win.x, win.y, win.w, win.h);
  if (photo) drawCover(g, photo, win.x, win.y, win.w, win.h);
  g.restore();
  g.strokeStyle = p.mid;
  g.lineWidth = 4;
  box(g, win.x, win.y, win.w, win.h, 12);
  g.stroke();

  const x = win.x + win.w + 66;
  const right = w - 104;
  // 생년월일 · 번호는 일부러 비워 둠: 진짜 신분증처럼 쓰이지 않게
  const rows: [string, string][] = [
    ["이름", name],
    [isSchool(design) || design === "silver" || design === "pearl" ? "소속" : "닉네임", second],
    ["생년월일", ""],
    ["번호", ""],
  ];
  const gap = (win.h - 20) / rows.length;
  rows.forEach(([k, v], i) => {
    const y = win.y + 30 + gap * i;
    g.fillStyle = label;
    g.font = `600 25px ${FONT}`;
    g.fillText(k, x, y);
    g.fillStyle = ink;
    if (v) fitText(g, v, x, y + 40, right - x, 42);
    g.strokeStyle = p.mid;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x, y + 68);
    g.lineTo(right, y + 68);
    g.stroke();
  });
  g.fillStyle = label;
  g.font = `700 22px ${FONT}`;
  g.fillText("DECO CARD · PAIRY · 신분증이 아니에요", win.x, h - 78);
  g.restore();
  return c;
}
