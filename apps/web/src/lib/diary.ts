// 다이어리 한 장의 내용과 자동 꾸미기 (그리기는 lib/diary-draw.ts)

import type { DecoContent, PenStroke, Placement } from "./booth/deco";

export const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
/** 종이의 가로 ÷ 세로 */
export const DIARY_ASPECT = 0.72;

export const FRAMES = {
  polaroid: { label: "폴라로이드" },
  black: { label: "블랙" },
  stamp: { label: "우표" },
  digicam: { label: "디카" },
  plain: { label: "흰 테두리" },
} as const;
export type FrameId = keyof typeof FRAMES;

export const TAPES = {
  pinkdot: { label: "핑크 도트", base: "#f9c3d4", ink: "#ffffff" },
  chocodot: { label: "초코 도트", base: "#5b4442", ink: "#ffe3ec" },
  gray: { label: "그레이 도트", base: "#8c8c90", ink: "#ffffff" },
  blue: { label: "하늘 줄무늬", base: "#c4ddf3", ink: "#ffffff" },
  check: { label: "노랑 체크", base: "#fdeaa8", ink: "#f3c65a" },
  lace: { label: "레이스", base: "#ffffff", ink: "#f4b9cb" },
} as const;
export type TapeId = keyof typeof TAPES;

export const PAPERS = {
  grid: { label: "모눈" },
  dot: { label: "점" },
  line: { label: "줄노트" },
  pink: { label: "핑크 줄무늬" },
  letter: { label: "핑크 편지지" },
  denim: { label: "데님" },
  choco: { label: "초코 도트" },
  rose: { label: "로즈 도트" },
} as const;
export type PaperId = keyof typeof PAPERS;
export const isPaper = (v: string): v is PaperId => v in PAPERS;

export type PhotoItem = { kind: "photo"; photo_id: string; aspect: number; frame: FrameId; caption: string };
export type TapeItem = { kind: "tape"; tape: TapeId };
export type DiaryItem = Placement & { id: string } & (DecoContent | PhotoItem | TapeItem);
export type DiaryDraft = { paper: PaperId; items: DiaryItem[]; strokes: PenStroke[] };

/** 'YYYY-MM' 이 맞는지 */
export const isMonth = (v: string | null): v is string => !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

type Rect = { x: number; y: number; w: number; h: number };
/** 틀의 모양. 틀 가로를 1 로 본 높이와 사진이 들어갈 창. 폴라로이드는 너무 길쭉한 사진을 창에 맞춰 자름 */
export function frameBox(frame: FrameId, aspect: number): { h: number; win: Rect } {
  if (frame === "digicam") return { h: 0.98, win: { x: 0.085, y: 0.205, w: 0.52, h: 0.68 } };
  const [side, bottom] = { polaroid: [0.055, 0.19], black: [0.075, 0.17], stamp: [0.085, 0.085], plain: [0.035, 0.035] }[frame];
  const a = frame === "stamp" || frame === "plain" ? aspect : Math.min(1.45, Math.max(0.78, aspect));
  const w = 1 - side * 2;
  return { h: side + w / a + bottom, win: { x: side, y: side, w, h: w / a } };
}
export const TAPE_H = 0.2; // 테이프 높이 ÷ 길이

const slots: Record<number, [x: number, y: number, size: number, rotation: number][]> = {
  1: [[0.52, 0.47, 0.66, -4]],
  2: [
    [0.42, 0.33, 0.52, -6],
    [0.62, 0.68, 0.52, 5],
  ],
  3: [
    [0.6, 0.27, 0.5, 4],
    [0.36, 0.52, 0.48, -9],
    [0.64, 0.75, 0.48, 6],
  ],
  4: [
    [0.35, 0.29, 0.44, -6],
    [0.72, 0.35, 0.42, 5],
    [0.36, 0.67, 0.43, 5],
    [0.73, 0.74, 0.43, -5],
  ],
};
type Pic = { id: string; width: number; height: number };

/** 그 달 사진으로 한 장 채우기 (최대 4장). 사진 · 테이프 · 제목만 놓고 나머지는 직접 꾸미게 비워 둠 */
export function autoPage(photos: Pic[], month: string, newId: () => string): DiaryItem[] {
  const pics = photos.slice(0, 4);
  if (!pics.length) return [];
  const frames: FrameId[] = ["polaroid", "black", "polaroid", "stamp"];
  const tapes: TapeId[] = ["pinkdot", "gray", "chocodot", "blue"];
  const out: DiaryItem[] = [];
  pics.forEach((p, i) => {
    const [x, y, size, rotation] = slots[pics.length][i];
    const aspect = p.width / p.height;
    const tall = aspect < 0.62; // 세로 스트립은 자르지 않고 얇은 흰 테두리로
    const frame = tall ? "plain" : frames[i];
    const s = tall ? size * 0.5 : size;
    const h = frameBox(frame, aspect).h * s * DIARY_ASPECT;
    out.push({ id: newId(), kind: "photo", photo_id: p.id, aspect, frame, caption: "", x, y, size: s, rotation: (rotation + 360) % 360 });
    out.push({ id: newId(), kind: "tape", tape: tapes[i], x, y: Math.max(0.05, y - h / 2 + 0.004), size: 0.19, rotation: (rotation * -2 + 360) % 360 });
  });
  out.push({ id: newId(), kind: "text", text: MONTHS[Number(month.slice(5)) - 1], color: "#FF4FA0", font: "pen", ink: "double", x: 0.27, y: 0.07, size: 0.13, rotation: 354 });
  return out;
}
