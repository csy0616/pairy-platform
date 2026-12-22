"use client";

// 포카(55×85mm) · 학생증 카드(85×55mm) 이미지 만들기
//   레이스 · 진주 카드는 그림 파일(public/cards)에 사진과 글자를 얹고 핑크 부분만 고른 색으로 바꿈. 학교 카드는 여기서 직접 그림

import { drawCover, loadImage, makeCanvas } from "@/lib/image";
import { qrDataUrl } from "@/lib/share";
import { loadDecoFonts } from "./deco";
import { drawPattern, pattern, type PatternId } from "./patterns";

const FONT = `"Pretendard Variable", Pretendard, sans-serif`;
const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
/** 카드에 손으로 쓴 글씨 */
const HAND = `"Nanum Pen Script", "Gaegu", "Yomogi", ${FONT}`;
/** 폭에 맞을 때까지 글자를 줄임 */
function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, px: number, weight = 800, family = FONT) {
  let s = px;
  do g.font = `${weight} ${s}px ${family}`;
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

function palette(color: CardColor) {
  if (color === "white") return { base: "#FFFFFF", soft: "#F1EEF2", mid: "#D9D3DC", deep: "#8C8490", ink: "#2A2328" };
  if (color === "black") return { base: "#242127", soft: "#34303A", mid: "#5A5462", deep: "#141216", ink: "#FFFFFF" };
  const h = CARD_COLORS[color].hue;
  const s = color === "navy" ? 55 : 70;
  return { base: `hsl(${h} ${s}% 95%)`, soft: `hsl(${h} ${s}% 89%)`, mid: `hsl(${h} ${s}% 76%)`, deep: `hsl(${h} ${s * 0.8}% ${color === "navy" ? 32 : 52}%)`, ink: "#2A2328" };
}

export type IdCardInput = {
  design: CardDesign;
  color: CardColor;
  photo: (CanvasImageSource & { width: number; height: number }) | null;
  name: string;
  second: string;
  school: string;
  /** 발급 도장에 찍을 날짜 (없으면 도장도 없음) */
  stamp?: string;
  /** 카드 바깥을 투명하게 (PNG 로 쓸 때) */
  clear?: boolean;
};
export type SlotRect = { x: number; y: number; w: number; h: number };
/** 카드 안 자리 (0~1): 사진, 글씨 두 줄, 도장 가운데와 지름 */
export type CardSlots = { aspect: number; photo: SlotRect; texts: [SlotRect, SlotRect]; stamp: { x: number; y: number; size: number } };
export const isSchool = (d: CardDesign) => d === "schoolA" || d === "schoolB";

/** 카드 그림에서의 자리. win = 사진 칸 [왼쪽, 위, 오른쪽, 아래], name · second = 글자 시작점 (W × H 기준) */
const CARD_ART = {
  pearl: { W: 1019, H: 639, win: [159, 185, 372, 499], name: [522, 316], second: [670, 432] },
  ribbon: { W: 1046, H: 669, win: [122, 141, 408, 535], name: [622, 302], second: [674, 447] },
  angel: { W: 1114, H: 725, win: [169, 182, 427, 535], name: [650, 303], second: [710, 444] },
  blacklace: { W: 1116, H: 729, win: [169, 185, 429, 534], name: [650, 303], second: [710, 444] },
  darkcheck: { W: 1048, H: 672, win: [134, 160, 397, 513], name: [616, 274], second: [676, 415] },
  silver: { W: 983, H: 639, win: [159, 179, 374, 499], name: [522, 318], second: [674, 435] },
} as const;
export const CARD_FILE: Partial<Record<CardDesign, string>> = { pearl: "pearl", ribbon: "check", angel: "angel", blacklace: "black", darkcheck: "dark", silver: "silver" };

/** 학교 카드의 자리 (px) */
function schoolBox(design: CardDesign) {
  const { h } = ID_CARD;
  const bar = design === "schoolA"; // 가로띠면 이름을 띠 위에
  const top = bar ? 204 : 160;
  const win = { x: bar ? 110 : 130, y: top, w: 330, h: Math.min(440, h - top - 104) };
  return { bar, win, x: win.x + win.w + 66, right: ID_CARD.w - 104, gap: (win.h - 20) / 4 };
}

const STAMP = 176; // 도장 지름 (px)
export function cardSlots(design: CardDesign): CardSlots {
  const W = ID_CARD.w;
  let H: number = ID_CARD.h;
  let win: SlotRect;
  let lines: SlotRect[];
  if (isSchool(design)) {
    const b = schoolBox(design);
    win = b.win;
    lines = [0, 1].map((i) => ({ x: b.x - 6, y: b.win.y + 30 + b.gap * i + 14, w: b.right - b.x + 8, h: 52 }));
  } else {
    const a = CARD_ART[design as keyof typeof CARD_ART];
    const s = W / a.W;
    H = Math.round(a.H * s);
    win = { x: a.win[0] * s, y: a.win[1] * s, w: (a.win[2] - a.win[0]) * s, h: (a.win[3] - a.win[1]) * s };
    lines = [a.name, a.second].map(([x, y], i) => ({ x: x * s - 6, y: y * s - 54, w: i ? 230 : 290, h: 64 }));
  }
  const unit = (r: SlotRect) => ({ x: r.x / W, y: r.y / H, w: r.w / W, h: r.h / H });
  return {
    aspect: W / H,
    photo: unit(win),
    texts: [unit(lines[0]), unit(lines[1])],
    stamp: { x: (win.x + win.w + 62) / W, y: (win.y + win.h - 58) / H, size: STAMP / W },
  };
}

/** 고무 도장: 잉크가 고르지 않게 묻은 둥근 도장. 관공서 직인과 헷갈리지 않게 페어리 이름만 넣음 */
export async function stampCanvas(date: string) {
  const [c, g] = makeCanvas(STAMP * 2, STAMP * 2);
  const r = STAMP;
  await Promise.all([loadDecoFonts(), document.fonts.ready]);
  await document.fonts.load(`40px "Bagel Fat One"`, "발급완료").catch(() => {});
  g.translate(r, r);
  g.rotate(-0.24);
  g.strokeStyle = g.fillStyle = "#D7263D";
  g.lineWidth = 11;
  g.beginPath();
  g.arc(0, 0, r - 12, 0, 7);
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, r - 27, 0, 7);
  g.stroke();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `72px "Bagel Fat One", ${FONT}`;
  g.fillText("발급완료", 0, 4, r * 1.6);
  g.font = `800 28px ${FONT}`;
  g.fillText("PAIRY", 0, -66);
  g.font = `700 25px ${FONT}`;
  g.fillText(date, 0, 68);
  // 잉크가 덜 묻은 자리. 같은 카드는 늘 같은 무늬가 되게 난수 대신 식으로
  g.globalCompositeOperation = "destination-out";
  for (let i = 1; i < 460; i++) {
    const a = i * 2.39996;
    const d = Math.sqrt(i / 460) * r;
    const k = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    g.globalAlpha = 0.25 + k * 0.6;
    g.beginPath();
    g.arc(Math.cos(a) * d, Math.sin(a) * d, k * k * 5.5, 0, 7);
    g.fill();
  }
  return c;
}

async function putStamp(g: CanvasRenderingContext2D, design: CardDesign, date: string, w: number, h: number) {
  const at = cardSlots(design).stamp;
  g.save();
  g.globalAlpha = 0.9; // 어두운 사진 위에서도 보이게 겹치기(multiply) 대신
  g.drawImage(await stampCanvas(date), at.x * w - STAMP / 2, at.y * h - STAMP / 2, STAMP, STAMP);
  g.restore();
}

/** 카드의 핑크 부분만 고른 색으로. 검정 레이스 · 진주 · 은색 글자는 채도가 없어서 그대로 남음 */
function recolor(px: Uint8ClampedArray, color: CardColor) {
  if (color === "pink") return;
  const hue = CARD_COLORS[color].hue;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], gg = px[i + 1], b = px[i + 2];
    const max = Math.max(r, gg, b);
    const c = max - Math.min(r, gg, b);
    if (c < 7 || r !== max || b < gg - 6) continue; // 핑크 계열이 아니면 그대로
    let l = (max * 2 - c) / 510;
    let k = c / 255;
    if (hue === null) {
      k *= 0.06;
      l = color === "black" ? l * 0.3 : Math.min(1, l * 1.06);
    } else if (color === "navy") {
      l = l * 0.5;
      k = Math.min(0.5, k * 2);
    } else if (color === "yellow") k *= 1.7;
    k = Math.min(k, 1 - Math.abs(2 * l - 1));
    const h = (hue ?? 0) / 60;
    const x = k * (1 - Math.abs((h % 2) - 1));
    const [a1, b1, c1] = h < 1 ? [k, x, 0] : h < 2 ? [x, k, 0] : h < 3 ? [0, k, x] : h < 4 ? [0, x, k] : h < 5 ? [x, 0, k] : [k, 0, x];
    const m = l - k / 2;
    px[i] = (a1 + m) * 255;
    px[i + 1] = (b1 + m) * 255;
    px[i + 2] = (c1 + m) * 255;
  }
}

async function artCard(design: keyof typeof CARD_ART, { color, photo, name, second, stamp, clear }: IdCardInput) {
  const a = CARD_ART[design];
  const w = ID_CARD.w;
  const s = w / a.W;
  const h = Math.round(a.H * s);
  const [c, g] = makeCanvas(w, h);
  const img = await loadImage(`/cards/${CARD_FILE[design]}.webp`);
  await Promise.all([loadDecoFonts(), document.fonts.ready]);
  await document.fonts.load(`40px "Nanum Pen Script"`, name + second).catch(() => {});
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, w, h);
  if (color !== "pink") {
    const d = g.getImageData(0, 0, w, h);
    recolor(d.data, color);
    g.putImageData(d, 0, 0);
  }
  g.globalCompositeOperation = "destination-over"; // JPEG 는 투명이 없어서 카드 바깥을 흰색으로
  g.fillStyle = "#FFFFFF";
  if (!clear) g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
  if (photo) {
    const [x1, y1, x2, y2] = a.win.map((v) => v * s);
    g.save();
    box(g, x1, y1, x2 - x1, y2 - y1, 6);
    g.clip();
    drawCover(g, photo, x1, y1, x2 - x1, y2 - y1);
    g.restore();
  }
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.fillStyle = color === "black" || color === "navy" ? "#FFFFFF" : "#1F1A22";
  fitText(g, name, a.name[0] * s, a.name[1] * s - 2, 270, 58, 400, HAND);
  fitText(g, second, a.second[0] * s, a.second[1] * s - 2, 215, 54, 400, HAND);
  // 어떤 디자인이든 꾸미기용 표시가 남게
  g.font = `700 18px ${FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const mark = "DECO CARD · PAIRY · 신분증이 아니에요";
  const mw = g.measureText(mark).width + 36;
  g.fillStyle = "rgba(255,255,255,0.9)";
  box(g, w / 2 - mw / 2, h - 38, mw, 30, 15);
  g.fill();
  g.fillStyle = "#5A5462";
  g.fillText(mark, w / 2, h - 22);
  if (stamp) await putStamp(g, design, stamp, w, h);
  return c;
}

export async function idCard(input: IdCardInput) {
  const { design, color, photo, name, second, school, stamp, clear } = input;
  if (design !== "schoolA" && design !== "schoolB") return artCard(design, input);
  const { w, h } = ID_CARD;
  const [c, g] = makeCanvas(w, h);
  await Promise.all([loadDecoFonts(), document.fonts.ready]);
  await document.fonts.load(`40px "Nanum Pen Script"`, name + second).catch(() => {});
  const p = palette(color);
  g.fillStyle = "#FFFFFF"; // JPEG 는 투명이 없어서 둥근 모서리 바깥을 흰색으로
  if (!clear) g.fillRect(0, 0, w, h);
  g.save();
  box(g, 0, 0, w, h, 44);
  g.clip();
  g.fillStyle = color === "black" ? p.soft : "#FFFFFF";
  g.fillRect(0, 0, w, h);

  g.fillStyle = color === "white" ? "#5A5462" : p.deep;
  if (design === "schoolA") g.fillRect(0, 0, w, 150);
  else g.fillRect(0, 0, 74, h);

  // 글자
  const label = color === "black" ? "rgba(255,255,255,0.66)" : "#8C8489";
  const ink = color === "black" ? "#FFFFFF" : p.ink;
  g.textBaseline = "middle";
  g.textAlign = "left";
  const { bar, win, x, right, gap } = schoolBox(design);
  g.fillStyle = bar ? "#FFFFFF" : ink;
  fitText(g, school || "학교 이름", bar ? 64 : 130, bar ? 78 : 86, 700, 52);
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

  // 생년월일 · 번호는 일부러 비워 둠: 진짜 신분증처럼 쓰이지 않게
  const rows: [string, string][] = [
    ["이름", name],
    ["소속", second],
    ["생년월일", ""],
    ["번호", ""],
  ];
  rows.forEach(([k, v], i) => {
    const y = win.y + 30 + gap * i;
    g.fillStyle = label;
    g.font = `600 25px ${FONT}`;
    g.fillText(k, x, y);
    g.fillStyle = ink;
    if (v) fitText(g, v, x, y + 42, right - x, 60, 400, HAND);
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
  if (stamp) await putStamp(g, design, stamp, w, h);
  return c;
}
