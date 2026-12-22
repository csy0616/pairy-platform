// 네컷 레이아웃 계산 (그리기와 분리해서 테스트하기 쉽게)

export type CutCount = 1 | 2 | 3 | 4;
export type Rect = { x: number; y: number; w: number; h: number };
export type StripLayout = { width: number; height: number; cells: Rect[]; footer: Rect };

const W = 1200;
const PAD = 48;
const GAP = 24;
const FOOTER = 168;

/** 컷 하나의 가로 ÷ 세로. 카메라 화면도 이 비율로 보여 줘야 찍은 그대로 나옴 */
export const CUT_ASPECT: Record<CutCount, number> = { 1: 3 / 4, 2: 4 / 3, 3: 4 / 3, 4: 3 / 4 };

export function stripLayout(cuts: CutCount): StripLayout {
  const cols = cuts === 4 ? 2 : 1;
  const w = (W - PAD * 2 - GAP * (cols - 1)) / cols;
  const h = w / CUT_ASPECT[cuts];
  const cells = Array.from({ length: cuts }, (_, i) => ({
    x: PAD + (i % cols) * (w + GAP),
    y: PAD + Math.floor(i / cols) * (h + GAP),
    w,
    h,
  }));
  const rows = cuts / cols;
  const bottom = PAD + rows * h + (rows - 1) * GAP;
  return { width: W, height: Math.round(bottom + FOOTER), cells, footer: { x: PAD, y: bottom, w: W - PAD * 2, h: FOOTER } };
}

/** 원본 비율을 지키면서 상자 안에 다 들어가게 (스토리 내보내기) */
export function fitInside(w: number, h: number, box: Rect): Rect {
  const s = Math.min(box.w / w, box.h / h);
  return { x: box.x + (box.w - w * s) / 2, y: box.y + (box.h - h * s) / 2, w: w * s, h: h * s };
}
