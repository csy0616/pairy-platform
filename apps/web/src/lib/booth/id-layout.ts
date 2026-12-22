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

export function idSheet(size: IdSize): { width: number; height: number; mm: number; cells: Rect[] } {
  const s = ID_SIZES[size];
  const w = s.w * MM;
  const h = s.h * MM;
  const W = PAPER.w * MM;
  const H = PAPER.h * MM;
  const gap = 1.2 * MM;
  const left = (W - w * 4 - gap * 3) / 2;
  const top = Math.max(1 * MM, (H - 7 * MM - h * 2 - gap) / 2); // 아래 7mm 는 도장 자리
  return {
    width: Math.round(W),
    height: Math.round(H),
    mm: MM,
    cells: Array.from({ length: 8 }, (_, i) => ({ x: left + (i % 4) * (w + gap), y: top + Math.floor(i / 4) * (h + gap), w, h })),
  };
}
