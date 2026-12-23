"use client";

// 증명사진: 배경 바꾸기 + 모눈 인화지 8장 배치

import { makeCanvas } from "@/lib/image";
import { idSheet, type IdSize } from "./id-layout";

/** 위 -> 아래 색. 두 색이면 사진관 배경지 같은 그라데이션 */
export const ID_BACKDROPS = {
  blue: { label: "블루", colors: ["#3A88FF", "#FBFDFF"] },
  studio: { label: "스튜디오", colors: ["#4F9FE3", "#7DBEF2"] },
  sky: { label: "하늘", colors: ["#8CC7F7", "#EAF6FF"] },
  gray: { label: "그레이", colors: ["#8F98A5", "#E6EAEF"] },
  pink: { label: "핑크", colors: ["#F58CB5", "#FFEAF2"] },
  peach: { label: "피치", colors: ["#FFB08F", "#FFF0E4"] },
  lavender: { label: "라벤더", colors: ["#A68BEA", "#F1EAFF"] },
  mint: { label: "민트", colors: ["#6FCDB8", "#E8FBF5"] },
  sunset: { label: "노을", colors: ["#8E9BF0", "#FFD3DF"] },
  cream: { label: "크림", colors: ["#EADBC4", "#FBF6EC"] },
  solid: { label: "하늘 단색", colors: ["#A9D3F5", "#A9D3F5"] },
  white: { label: "흰색", colors: ["#FFFFFF", "#FFFFFF"] },
} as const;
export type BackdropId = keyof typeof ID_BACKDROPS;
export const backdropCss = (id: BackdropId) => `linear-gradient(180deg, ${ID_BACKDROPS[id].colors[0]}, ${ID_BACKDROPS[id].colors[1]})`;

export function withBackdrop(person: HTMLCanvasElement, backdrop: BackdropId) {
  const [c, g] = makeCanvas(person.width, person.height);
  const [top, bottom] = ID_BACKDROPS[backdrop].colors;
  const gr = g.createLinearGradient(0, 0, 0, c.height);
  gr.addColorStop(0, top);
  gr.addColorStop(1, bottom);
  g.fillStyle = gr;
  g.fillRect(0, 0, c.width, c.height);
  if (top !== bottom) {
    // 머리 뒤에서 비추는 조명
    const l = g.createRadialGradient(c.width / 2, c.height * 0.42, 0, c.width / 2, c.height * 0.42, c.width * 0.72);
    l.addColorStop(0, "rgba(255,255,255,0.16)");
    l.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = l;
    g.fillRect(0, 0, c.width, c.height);
  }
  g.drawImage(person, 0, 0);
  return c;
}

/** 인화지 안내문 */
export const SHEET_TEXT = {
  ko: {
    label: "한국어",
    use: "이력서, 기타 증명용",
    size: (w: number, h: number) => ` (세로 ${(h / 10).toFixed(1)}cm × 가로 ${(w / 10).toFixed(1)}cm)`,
    cut: "사용할 크기에 맞춰 잘라서 쓰세요.",
    grid: "한 칸은 1mm예요. 자를 때 기준으로 쓰세요. (5mm마다 진한 선)",
    contact: "Pairy 사진관",
  },
  ja: {
    label: "日本語",
    use: "履歴書・その他証明用",
    size: (w: number, h: number) => `（縦${(h / 10).toFixed(1)}㎝×横${(w / 10).toFixed(1)}㎝）`,
    cut: "ご利用のサイズに合わせてカットしてご利用ください。",
    grid: "1マス1ミリ間隔です。カットの目安にご利用ください。（5ミリごとに実線）",
    contact: "お問い合わせ先　Pairy 写真館",
  },
  none: { label: "글자 없음", use: "", size: () => "", cut: "", grid: "", contact: "" },
} as const;
export type SheetLang = keyof typeof SHEET_TEXT;

const FONT = `"Pretendard Variable", Pretendard, "Noto Sans JP", "Hiragino Sans", "Yu Gothic", Meiryo, sans-serif`;
const NAVY = "#23407F";

/** 사진관 기본 양식 인화지 (10×15cm, 300dpi). 모눈 한 칸이 실제 1mm. date = YYYY-MM-DD */
export async function printSheet(photo: HTMLCanvasElement, size: IdSize, date: string, lang: SheetLang = "ko") {
  const l = idSheet(size);
  const { mm, note, slip } = l;
  const t = SHEET_TEXT[lang];
  await document.fonts.ready;
  const [c, g] = makeCanvas(l.width, l.height);
  g.fillStyle = "#FCFBF7";
  g.fillRect(0, 0, c.width, c.height);
  // 모눈은 사진 자리에 맞춰 그어야 자르기 쉬움
  const grid = (step: number, color: string, w: number) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    for (let x = l.cells[0].x % step; x < c.width; x += step) {
      g.moveTo(x, 0);
      g.lineTo(x, c.height);
    }
    for (let y = l.cells[0].y % step; y < c.height; y += step) {
      g.moveTo(0, y);
      g.lineTo(c.width, y);
    }
    g.stroke();
  };
  grid(mm, "#D3CFC6", 1.2);
  grid(mm * 5, "#4C6CA8", 1.8);

  // 재단 표시: 사진마다 위아래 가운데
  const tri = (x: number, y: number, dir: 1 | -1) => {
    const s = mm * 0.85;
    g.fillStyle = NAVY;
    g.beginPath();
    g.moveTo(x - s, y);
    g.lineTo(x + s, y);
    g.lineTo(x, y + s * 1.9 * dir);
    g.fill();
  };
  g.imageSmoothingQuality = "high";
  for (const r of l.cells) {
    g.drawImage(photo, r.x, r.y, r.w, r.h);
    tri(r.x + r.w / 2, r.y - mm * 1.8, 1);
    tri(r.x + r.w / 2, r.y + r.h + mm * 1.8, -1);
  }

  if (lang === "none") return c;

  // 가운데 안내문
  const text = (s: string, x: number, y: number, font: string, color: string, max: number) => {
    g.font = font;
    // 모눈 위에서도 읽히게 종이색을 한 겹
    g.lineJoin = "round";
    g.lineWidth = 9;
    g.strokeStyle = "#FCFBF7";
    g.strokeText(s, x, y, max);
    g.fillStyle = color;
    g.fillText(s, x, y, max);
  };
  g.textAlign = "left";
  g.textBaseline = "middle";
  const my = note.y + note.h / 2;
  g.font = `800 31px ${FONT}`;
  const useW = Math.min(g.measureText(t.use).width, note.w * 0.24);
  text(t.use, note.x + 4, my, `800 31px ${FONT}`, "#16181D", note.w * 0.24);
  text(t.size(l.size.w, l.size.h), note.x + 4 + useW, my, `500 28px ${FONT}`, "#16181D", note.w * 0.19);
  const nx = note.x + note.w * 0.445;
  text(t.cut, nx, my - 15, `800 25px ${FONT}`, "#B3161B", note.w * 0.55);
  text(t.grid, nx, my + 17, `600 22px ${FONT}`, "#2C5DB0", note.w * 0.55);

  // 오른쪽 사진관 띠 (글자는 아래에서 위로): 이름과 찍은 날
  if (slip) {
    const bw = slip.w * 0.42;
    const x = slip.x + slip.w - bw;
    const bottom = slip.y + slip.h;
    const up = (s: string, y: number, align: CanvasTextAlign, max: number) => {
      g.save();
      g.translate(x + bw / 2, y);
      g.rotate(-Math.PI / 2);
      g.textAlign = align;
      g.font = `700 26px ${FONT}`;
      g.fillStyle = "#FFFFFF";
      g.fillText(s, 0, 1, max);
      g.restore();
    };
    g.fillStyle = "#3A88FF";
    g.fillRect(x, slip.y, bw, slip.h);
    up(t.contact, bottom - 18, "left", slip.h * 0.6);
    up(date.replaceAll("-", "."), slip.y + 18, "right", slip.h * 0.35);
  }
  return c;
}
