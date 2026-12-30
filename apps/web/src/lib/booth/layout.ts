// 네컷 레이아웃 계산 (그리기와 분리해서 테스트하기 쉽게)

export type Rect = { x: number; y: number; w: number; h: number };
export type StripLayout = { width: number; height: number; cells: Rect[]; footer: Rect };

const PAD = 48;
const GAP = 24;
const FOOTER = 168;
const TALL = 3 / 4;
const WIDE = 4 / 3;

/** 사진 방향(세로 t · 가로 w)마다 고를 수 있는 종이. aspect = 컷 하나의 가로 ÷ 세로. 카메라 화면도 이 비율로 보여 줘야 찍은 그대로 나옴 */
export const LAYOUTS = {
  t1: { label: "1컷", cuts: 1, cols: 1, aspect: TALL },
  t2: { label: "2컷", cuts: 2, cols: 2, aspect: TALL },
  t3: { label: "3컷", cuts: 3, cols: 3, aspect: TALL },
  t4: { label: "4컷", cuts: 4, cols: 2, aspect: TALL },
  t1b: { label: "1+3", cuts: 4, cols: 2, aspect: TALL },
  t6: { label: "6컷", cuts: 6, cols: 3, aspect: TALL },
  w1: { label: "1컷", cuts: 1, cols: 1, aspect: WIDE },
  w2: { label: "2컷", cuts: 2, cols: 1, aspect: WIDE },
  w3: { label: "3컷", cuts: 3, cols: 1, aspect: WIDE },
  w4: { label: "4컷", cuts: 4, cols: 2, aspect: WIDE },
  w1b: { label: "1+3", cuts: 4, cols: 1, aspect: WIDE },
  s4: { label: "긴 4컷", cuts: 4, cols: 1, aspect: WIDE },
} as const;
export type LayoutId = keyof typeof LAYOUTS;
export type Turn = "tall" | "wide";
export const turnOf = (id: LayoutId): Turn => (LAYOUTS[id].aspect < 1 ? "tall" : "wide");
export const layoutsOf = (turn: Turn) => (Object.keys(LAYOUTS) as LayoutId[]).filter((id) => turnOf(id) === turn);
/** 방향을 바꿔도 컷 수는 그대로. 그 방향에 없으면 네 컷 */
export const turned = (id: LayoutId, turn: Turn): LayoutId => {
  if (turnOf(id) === turn) return id;
  if (id === "t1b") return "w1b";
  if (id === "w1b") return "t1b";
  const key = `${turn === "tall" ? "t" : "w"}${LAYOUTS[id].cuts}`;
  return key in LAYOUTS ? (key as LayoutId) : turn === "tall" ? "t4" : "w4";
};
/** 예전에 저장해 둔 초안은 컷 수(1~4)만 있음 */
export const readLayout = (v: unknown): LayoutId => (typeof v === "string" && v in LAYOUTS ? (v as LayoutId) : (({ 1: "t1", 2: "w2", 3: "w3", 4: "t4" }) as Record<string, LayoutId>)[String(v)] ?? "t4");

/** 첫 컷은 크게, 나머지 셋은 작게. 세로 사진은 오른쪽에 쌓고 가로 사진은 아래에 나란히 */
function oneBig(tall: boolean): StripLayout {
  const W = tall ? 1600 : 1200;
  const room = W - PAD * 2;
  const big = tall ? (room - GAP / 2) * TALL : room;
  const bigH = big / (tall ? TALL : WIDE);
  const small = tall ? ((bigH - GAP * 2) / 3) * TALL : (room - GAP * 2) / 3;
  const smallH = small / (tall ? TALL : WIDE);
  const rest = [0, 1, 2].map((i) => (tall ? { x: PAD + big + GAP, y: PAD + i * (smallH + GAP), w: small, h: smallH } : { x: PAD + i * (small + GAP), y: PAD + bigH + GAP, w: small, h: smallH }));
  const bottom = PAD + bigH + (tall ? 0 : GAP + smallH);
  return { width: W, height: Math.round(bottom + FOOTER), cells: [{ x: PAD, y: PAD, w: big, h: bigH }, ...rest], footer: { x: PAD, y: bottom, w: room, h: FOOTER } };
}

export function stripLayout(id: LayoutId): StripLayout {
  const { cuts, cols, aspect } = LAYOUTS[id];
  if (id === "t1b" || id === "w1b") return oneBig(id === "t1b");
  const W = id === "s4" ? 960 : cols > 1 && (aspect > 1 || cuts <= cols) ? 1600 : 1200; // 옆으로 긴 종이는 넓게
  const w = (W - PAD * 2 - GAP * (cols - 1)) / cols;
  const h = w / aspect;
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
