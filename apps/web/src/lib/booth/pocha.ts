"use client";

// 포카(55×85mm) · 학생증 카드(85×55mm) 이미지 만들기
//   학생증은 팀이 만든 그림(public/cards)에 사진과 글자를 얹고, 레이스 · 진주 카드는 핑크 부분만, 학교 카드는 위쪽 띠만 고른 색으로 바꿈

import { drawCover, loadImage, makeCanvas } from "@/lib/image";
import { qrDataUrl } from "@/lib/share";
import { FIELD_MAPS, layoutFields, type CardFields, type FieldMap, type PlacedText } from "./card-fields";
import { loadDecoFonts } from "./deco";
import { drawPattern, pattern, type PatternId } from "./patterns";

const FONT = `"Pretendard Variable", Pretendard, sans-serif`;
const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
/** 학생증에 인쇄된 글씨와 비슷한 글꼴: 칸 글씨는 고딕, 학교 이름 · 교장은 명조 */
const PRINT = `"Pretendard Variable", Pretendard, "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif`;
const SERIF = `"Gowun Batang", "Noto Serif KR", "Hiragino Mincho ProN", "Yu Mincho", serif`;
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
  if (!name && !line) return c; // 글자를 안 넣으면 이름표도 없음
  const plate = { x: m, y: m + ph + 28, w: w - m * 2, h: 130 };
  g.fillStyle = "rgba(255,255,255,0.86)";
  box(g, plate.x, plate.y, plate.w, plate.h, 65);
  g.fill();
  g.fillStyle = pattern(frame).ink === "#FFFFFF" ? "#1F1A22" : pattern(frame).ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (name) fitText(g, name, w / 2, plate.y + (line ? 46 : 66), plate.w - 90, 54);
  if (line) fitText(g, line, w / 2, plate.y + (name ? 94 : 66), plate.w - 90, name ? 29 : 40, 600);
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
  schoolKr: "학교 · 한국",
  schoolJp: "학교 · 일본",
  beotkkot: "사립 벚꽃고",
  ouka: "私立 桜華学園",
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

export type IdCardInput = {
  design: CardDesign;
  color: CardColor;
  photo: (CanvasImageSource & { width: number; height: number }) | null;
  fields: CardFields;
  school: string;
  /** 발급 도장에 찍을 날짜 (없으면 도장도 없음) */
  stamp?: string;
  /** 카드 바깥을 투명하게 (PNG 로 쓸 때) */
  clear?: boolean;
};
export type SlotRect = { x: number; y: number; w: number; h: number };
/** 카드 안 자리 (0~1): 사진, 쓴 글씨(쓰는 순서대로), 도장 가운데와 지름 */
export type CardSlots = { aspect: number; photo: SlotRect; texts: { text: string; rect: SlotRect }[]; stamp: { x: number; y: number; size: number } };
type CardArt = {
  file: string;
  W: number;
  H: number;
  win: readonly [number, number, number, number];
  /** 학교 카드: principal = 비어 있는 교장 이름 줄 [시작, 끝]. 있으면 학교 이름도 직접 씀 */
  school?: { principal?: readonly [number, number] };
};
const SCHOOL = { W: 1200, H: 772, win: [97, 216, 443, 648] } as const;
/** 카드 그림에서의 자리. win = 사진 칸 [왼쪽, 위, 오른쪽, 아래] (W × H 기준). 글자 칸은 card-fields.ts */
const CARD_ART: Record<CardDesign, CardArt> = {
  pearl: { file: "pearl", W: 1019, H: 639, win: [159, 185, 372, 499] },
  ribbon: { file: "check", W: 1046, H: 669, win: [122, 141, 408, 535] },
  angel: { file: "angel", W: 1114, H: 725, win: [169, 182, 427, 535] },
  blacklace: { file: "black", W: 1116, H: 729, win: [169, 185, 429, 534] },
  darkcheck: { file: "dark", W: 1048, H: 672, win: [134, 160, 397, 513] },
  silver: { file: "silver", W: 983, H: 639, win: [159, 179, 374, 499] },
  schoolKr: { file: "school-kr", ...SCHOOL, school: { principal: [523, 790] } },
  schoolJp: { file: "school-jp", ...SCHOOL, school: { principal: [523, 864] } },
  beotkkot: { file: "school-beotkkot", ...SCHOOL, school: {} },
  ouka: { file: "school-ouka", ...SCHOOL, school: {} },
};
export const cardUrl = (d: CardDesign) => `/cards/${CARD_ART[d].file}.webp`;
export const isSchool = (d: CardDesign) => !!CARD_ART[d].school;
/** 학교 이름 칸이 비어 있어서 직접 쓰는 카드 */
export const namesSchool = (d: CardDesign) => !!CARD_ART[d].school?.principal;

export const fieldMap = (d: CardDesign): FieldMap => FIELD_MAPS[d];
const cardFont = (px: number) => `600 ${px}px ${PRINT}`;
async function placeTexts(g: CanvasRenderingContext2D, design: CardDesign, fields: CardFields): Promise<PlacedText[]> {
  await document.fonts.load(cardFont(40), Object.values(fields).join("") || "0").catch(() => {});
  g.font = cardFont(100);
  return layoutFields(fieldMap(design), fields, (t) => g.measureText(t).width / 100);
}

const STAMP = 176; // 도장 지름 (px)
export async function cardSlots(design: CardDesign, fields: CardFields): Promise<CardSlots> {
  const texts = await placeTexts(makeCanvas(1, 1)[1], design, fields);
  return { ...cardFrame(design), texts: texts.map((t) => ({ text: t.text, rect: toUnit(design, t.rect) })) };
}
const cardHeight = (design: CardDesign) => Math.round((CARD_ART[design].H * ID_CARD.w) / CARD_ART[design].W);
const toUnit = (design: CardDesign, r: SlotRect) => ({ x: r.x / ID_CARD.w, y: r.y / cardHeight(design), w: r.w / ID_CARD.w, h: r.h / cardHeight(design) });
function cardFrame(design: CardDesign): Omit<CardSlots, "texts"> {
  const W = ID_CARD.w;
  const a = CARD_ART[design];
  const s = W / a.W;
  const H = cardHeight(design);
  const win = { x: a.win[0] * s, y: a.win[1] * s, w: (a.win[2] - a.win[0]) * s, h: (a.win[3] - a.win[1]) * s };
  // 학교 카드는 글자를 가리지 않게 사진 모서리에 걸쳐 찍음
  const [dx, dy] = a.school ? [-22, -66] : [62, -58];
  return {
    aspect: W / H,
    photo: toUnit(design, win),
    stamp: { x: (win.x + win.w + dx) / W, y: (win.y + win.h + dy) / H, size: STAMP / W },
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
  const at = cardFrame(design).stamp;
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

/** 학교 카드의 남색 띠만 고른 색으로. 하얀 글자와 교표는 그대로 (띠 색과 흰색 사이를 비율대로 섞음) */
const BAND = { h: 171, r: 29, g: 67, b: 142 };
function recolorBand(px: Uint8ClampedArray, color: CardColor) {
  const hue = CARD_COLORS[color].hue;
  const [dr, dg, db] = color === "black" ? [34, 31, 37] : hue === null ? [140, 132, 144] : hsl(hue, 0.52, color === "yellow" ? 0.42 : 0.5);
  for (let i = 0; i < px.length; i += 4) {
    const t = Math.max(0, Math.min(1, (px[i] - BAND.r) / (250 - BAND.r)));
    px[i] = dr + (255 - dr) * t;
    px[i + 1] = dg + (255 - dg) * t;
    px[i + 2] = db + (255 - db) * t;
  }
}
function hsl(h: number, s: number, l: number): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [f(0), f(8), f(4)];
}

/** 인쇄된 글자 지우기: 줄마다 양옆 바탕색을 이어서 채움 */
function wipe(g: CanvasRenderingContext2D, [x1, y1, x2, y2]: [number, number, number, number]) {
  const d = g.getImageData(Math.round(x1), Math.round(y1), Math.round(x2 - x1), Math.round(y2 - y1));
  const w = d.width;
  for (let y = 0; y < d.height; y++) {
    const a = y * w * 4;
    const b = a + (w - 1) * 4;
    for (let x = 1; x < w - 1; x++) for (let k = 0; k < 3; k++) d.data[a + x * 4 + k] = d.data[a + k] + ((d.data[b + k] - d.data[a + k]) * x) / (w - 1);
  }
  g.putImageData(d, Math.round(x1), Math.round(y1));
}

export async function idCard({ design, color, photo, fields, school, stamp, clear }: IdCardInput) {
  const a = CARD_ART[design];
  const w = ID_CARD.w;
  const s = w / a.W;
  const h = cardHeight(design);
  const [c, g] = makeCanvas(w, h);
  const img = await loadImage(cardUrl(design));
  await document.fonts.ready;
  if (a.school?.principal) {
    await import("@fontsource/gowun-batang/700.css").catch(() => {});
    await document.fonts.load(`700 40px "Gowun Batang"`, `${school}PAIRY`).catch(() => {});
  }
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, w, h);
  if (color !== (a.school ? "navy" : "pink")) {
    const d = g.getImageData(0, 0, w, a.school ? BAND.h : h);
    if (a.school) recolorBand(d.data, color);
    else recolor(d.data, color);
    g.putImageData(d, 0, 0);
  }
  g.globalCompositeOperation = "destination-over"; // JPEG 는 투명이 없어서 카드 바깥을 흰색으로
  g.fillStyle = "#FFFFFF";
  if (!clear) g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
  if (photo) {
    const [x1, y1, x2, y2] = a.win.map((v) => v * s);
    g.save();
    box(g, x1, y1, x2 - x1, y2 - y1, a.school ? 2 : 6);
    g.clip();
    drawCover(g, photo, x1, y1, x2 - x1, y2 - y1, a.school ? 0.3 : 0.5);
    g.restore();
  }
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  const texts = await placeTexts(g, design, fields);
  const cover = fieldMap(design).date?.cover;
  if (cover && texts.some((t) => t.key === "date")) wipe(g, cover);
  g.fillStyle = a.school ? "#14294B" : color === "black" || color === "navy" ? "#FFFFFF" : "#1F1A22";
  for (const t of texts) {
    g.font = cardFont(t.px);
    g.fillText(t.text, t.x, t.y);
  }
  const line = a.school?.principal;
  if (line) {
    // 교장 이름 칸은 늘 PAIRY: 실제 학교 이름을 써도 진짜 증명서가 되지 않게
    g.textAlign = "right";
    fitText(g, "PAIRY", line[1] - 4, 712, line[1] - line[0] - 20, 42, 700, SERIF);
    g.textAlign = "left";
    g.fillStyle = "#FFFFFF";
    fitText(g, school, 204, 106, 606, 72, 700, SERIF);
  }
  // 어떤 디자인이든 꾸미기용 표시가 남게. 생년월일 · 번호를 쓸 수 있으니 눈에 띄는 크기로
  g.font = `700 22px ${FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const mark = "DECO CARD · PAIRY · 신분증이 아니에요";
  const mw = g.measureText(mark).width + 36;
  const [mx, my] = a.school ? [46 + mw / 2, 722] : [w / 2, h - 23];
  g.fillStyle = a.school ? "#E3E2E8" : "rgba(255,255,255,0.9)";
  box(g, mx - mw / 2, my - 18, mw, 36, 18);
  g.fill();
  g.fillStyle = "#5A5462";
  g.fillText(mark, mx, my + 1);
  if (stamp) await putStamp(g, design, stamp, w, h);
  return c;
}
