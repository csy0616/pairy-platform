import type { Rect } from "./layout";

// 크기는 mm. 인쇄하면 실제 크기로 나오게 300dpi 로 계산
export const ID_SIZES = {
  id: { label: "증명 3×4", w: 30, h: 40 },
  half: { label: "반명함", w: 35, h: 45 },
  square: { label: "프사 1:1", w: 35, h: 35 },
} as const;
export type IdSize = keyof typeof ID_SIZES;

const MM = 300 / 25.4;
const PAPER = { w: 152, h: 102 }; // 10×15cm(4×6인치) 인화지, 가로로

/** 사진관 기본 양식: 4장씩 두 줄, 가운데 안내문 띠, 자리가 남으면 오른쪽에 영수증 칸 (slip) */
export function idSheet(size: IdSize): {
  width: number;
  height: number;
  mm: number;
  size: { w: number; h: number };
  cells: Rect[];
  note: Rect;
  slip: Rect | null;
} {
  const s = ID_SIZES[size];
  const gap = 1;
  const band = s.h > 42 ? 7.5 : 10; // 안내문 자리
  const photos = s.w * 4 + gap * 3;
  const top = (PAPER.h - s.h * 2 - band) / 2;
  const roomy = PAPER.w - photos > 26;
  const left = roomy ? 6 : (PAPER.w - photos) / 2;
  const px = (x: number, y: number, w: number, h: number): Rect => ({ x: x * MM, y: y * MM, w: w * MM, h: h * MM });
  return {
    width: Math.round(PAPER.w * MM),
    height: Math.round(PAPER.h * MM),
    mm: MM,
    size: s,
    cells: Array.from({ length: 8 }, (_, i) => px(left + (i % 4) * (s.w + gap), top + Math.floor(i / 4) * (s.h + band), s.w, s.h)),
    note: px(left, top + s.h, photos, band),
    slip: roomy ? px(left + photos + 4, top + s.h + band - 1, PAPER.w - left - photos - 8, s.h - 2) : null,
  };
}
