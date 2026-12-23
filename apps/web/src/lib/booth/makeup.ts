// =============================================================
//  메이크업: 쉐딩 · 하이라이트 · 눈 화장 · 블러셔 · 립
//   - 얼굴 점 위에 색을 얇게 여러 겹. 피부 결이 비치게 곱하기 · 스크린으로 얹음
//   - Safari 는 canvas filter 를 못 써서, 화면 밖에 그린 모양의 그림자만 남겨 번지게 함
//   - 눈동자와 흰자에는 묻지 않게 눈 안쪽은 오려 냄 (렌즈만 눈 안쪽에)
// =============================================================

import { wearLens } from "./lens";
import { EYES, LIP_IN, LIP_OUT, OVAL, dist, eyeFrame, hair, mid, noiseAt, onCurve, type Pt } from "./face-geo";

type Level = { contour: number; nose: number; high: number; shadow: number; liner: number; under: number; spike: number; lens: number; brow: number; flush: number; plump: number }; // 각 0~5
/** tone 색 · cheek 블러셔 색(0 이면 tone 을 따름) · tail 눈꼬리(0 올림, 1 내림) · iris 렌즈 종류 · curl 속눈썹 모양 · mole 점 자리(0 없음) */
type Style = { tone: number; cheek: number; tail: number; iris: number; curl: number; mole: number };
export type Makeup = Level & Style;
export const MAKEUP_OFF: Makeup = { contour: 0, nose: 0, high: 0, shadow: 0, liner: 0, under: 0, spike: 0, lens: 0, brow: 0, flush: 0, plump: 0, tone: 0, cheek: 0, tail: 0, iris: 0, curl: 0, mole: 0 };
export const MAKEUP_KEYS = ["contour", "nose", "high", "shadow", "liner", "under", "spike", "lens", "brow", "flush", "plump", "mole"] as const;
export const MAKEUP_LABEL: Record<keyof Level, string> = { contour: "얼굴 쉐딩", nose: "코 쉐딩", high: "하이라이트", shadow: "섀도", liner: "아이라인", under: "언더 화이트", spike: "인조 속눈썹", lens: "렌즈", brow: "눈썹 결", flush: "눈 밑 블러셔", plump: "통통 립" };
export const MAKEUP_GROUPS: { label: string; keys: (keyof Level)[] }[] = [
  { label: "윤곽", keys: ["contour", "nose", "high"] },
  { label: "눈", keys: ["shadow", "liner", "under", "spike", "lens", "brow"] },
  { label: "볼과 입술", keys: ["flush", "plump"] },
];
export const TONES = [
  { label: "핑크", dot: "#ef8fae", shadow: "206,104,132", deep: "120,58,66", blush: "255,98,132", lip: "224,84,116", rim: "158,74,84" },
  { label: "코랄", dot: "#f29a80", shadow: "212,122,92", deep: "126,70,52", blush: "255,122,92", lip: "230,92,74", rim: "160,80,66" },
  { label: "브라운", dot: "#b98672", shadow: "160,108,92", deep: "92,58,50", blush: "226,126,108", lip: "190,98,90", rim: "132,74,64" },
  { label: "블루", dot: "#9db2d6", shadow: "104,128,176", deep: "70,72,104", blush: "250,116,152", lip: "222,108,132", rim: "150,78,92" },
  { label: "모브", dot: "#b58aa6", shadow: "168,108,146", deep: "88,56,82", blush: "206,104,150", lip: "192,86,122", rim: "128,66,88" },
  { label: "피치", dot: "#f5b79a", shadow: "226,152,116", deep: "138,88,66", blush: "255,142,104", lip: "236,118,96", rim: "166,92,74" },
];
// 번호로 저장하므로 새 색은 뒤에만 붙임
export const CHEEKS_COLORS = [
  { label: "색 맞춤", dot: "conic-gradient(#ef8fae, #f29a80, #b98672, #9db2d6, #ef8fae)", rgb: null },
  { label: "베이비핑크", dot: "#ffb9c9", rgb: "255,138,166" },
  { label: "로즈", dot: "#ec7f9b", rgb: "236,88,122" },
  { label: "핫핑크", dot: "#ff5f9f", rgb: "255,56,134" },
  { label: "코랄", dot: "#ff8f78", rgb: "255,112,84" },
  { label: "피치", dot: "#ffb092", rgb: "255,142,104" },
  { label: "살구", dot: "#f7b27a", rgb: "246,146,84" },
  { label: "라벤더", dot: "#cba6ea", rgb: "188,124,228" },
  { label: "모브", dot: "#c088a4", rgb: "188,104,142" },
  { label: "베리", dot: "#c04a72", rgb: "196,52,96" },
  { label: "브릭", dot: "#c9694f", rgb: "202,84,62" },
  { label: "누드", dot: "#dba08c", rgb: "214,128,106" },
];
export const TAILS = [{ label: "올림" }, { label: "내림" }];
export const CURLS = [{ label: "내추럴" }, { label: "가닥" }, { label: "뾰족" }, { label: "캣아이" }];
export const MOLES = [{ label: "없음" }, { label: "눈 밑" }, { label: "코 옆" }, { label: "입가" }];
export const MAKEUP_PRESETS: { name: string; value: Makeup }[] = [
  { name: "끄기", value: MAKEUP_OFF },
  { name: "데일리", value: { ...MAKEUP_OFF, contour: 1, nose: 1, high: 1, shadow: 1, liner: 1, spike: 1, brow: 1, flush: 1, plump: 1, tone: 1 } },
  { name: "맑은", value: { ...MAKEUP_OFF, contour: 1, nose: 2, high: 2, shadow: 1, liner: 1, under: 1, spike: 2, lens: 3, brow: 1, flush: 2, plump: 2, iris: 1, curl: 1 } },
  { name: "강아지", value: { ...MAKEUP_OFF, contour: 1, nose: 1, high: 1, shadow: 2, liner: 2, under: 2, spike: 2, lens: 2, brow: 1, flush: 2, plump: 2, tail: 1, iris: 3 } },
  { name: "여우", value: { ...MAKEUP_OFF, contour: 2, nose: 2, high: 2, shadow: 2, liner: 3, spike: 3, lens: 2, brow: 2, flush: 1, plump: 2, tone: 2, iris: 4, curl: 3, mole: 1 } },
  { name: "인형", value: { ...MAKEUP_OFF, contour: 2, nose: 2, high: 2, shadow: 3, liner: 2, under: 2, spike: 3, lens: 3, brow: 1, flush: 3, plump: 3, iris: 9, curl: 1 } },
  { name: "블루", value: { ...MAKEUP_OFF, contour: 2, nose: 2, high: 2, shadow: 3, liner: 2, under: 1, spike: 3, lens: 3, brow: 1, flush: 2, plump: 2, tone: 3, iris: 7, curl: 1 } },
  { name: "갸루", value: { ...MAKEUP_OFF, contour: 3, nose: 3, high: 3, shadow: 3, liner: 3, under: 3, spike: 4, lens: 4, brow: 2, flush: 3, plump: 3, tail: 1, iris: 6, curl: 2 } },
  { name: "찐 갸루", value: { ...MAKEUP_OFF, contour: 4, nose: 4, high: 4, shadow: 4, liner: 4, under: 5, spike: 5, lens: 5, brow: 2, flush: 3, plump: 4, tone: 2, tail: 1, iris: 5, curl: 2, mole: 1 } },
];

/**
 * 속눈썹 모양. 자리 t 는 0 눈꼬리 ~ 1 눈 앞머리
 * peaks 끝이 모이는 가닥 [자리, 길이, 올 수] · spread 가닥 뿌리 너비 · fill 사이 잔털 수와 길이 · low 아래 가닥 [자리, 길이]
 */
const LASH: { peaks: [number, number, number][]; spread: number; bold: number; fill: [number, number]; low: [number, number][]; twin: number }[] = [
  {
    peaks: [[0.02, 0.9, 5], [0.1, 1, 5], [0.19, 0.96, 5], [0.28, 0.93, 4], [0.37, 0.9, 4], [0.46, 0.86, 4], [0.55, 0.8, 4], [0.64, 0.72, 3], [0.73, 0.6, 3], [0.82, 0.46, 3]],
    spread: 0.06, bold: 0.8, fill: [26, 0.52], twin: 1,
    low: [[0.08, 0.5], [0.16, 0.48], [0.24, 0.42], [0.32, 0.42], [0.41, 0.36], [0.5, 0.32], [0.6, 0.26]],
  },
  {
    peaks: [[0.03, 0.98, 7], [0.15, 0.92, 7], [0.28, 1.08, 7], [0.42, 0.94, 7], [0.55, 1.02, 6], [0.68, 0.78, 6], [0.8, 0.6, 5]],
    spread: 0.085, bold: 1, fill: [30, 0.44], twin: 2,
    low: [[0.06, 0.66], [0.15, 0.54], [0.25, 0.58], [0.36, 0.44], [0.48, 0.46], [0.6, 0.32]],
  },
  {
    peaks: [[0.02, 1.1, 10], [0.2, 0.92, 9], [0.4, 1.26, 10], [0.6, 1.02, 9], [0.78, 0.72, 7]],
    spread: 0.105, bold: 1.25, fill: [32, 0.42], twin: 3,
    low: [[0.05, 0.84], [0.17, 0.66], [0.3, 0.76], [0.44, 0.54], [0.58, 0.44]],
  },
  {
    peaks: [[-0.01, 1.5, 11], [0.09, 1.3, 10], [0.2, 1.06, 9], [0.32, 0.84, 7], [0.45, 0.7, 6], [0.58, 0.58, 5], [0.71, 0.46, 4]],
    spread: 0.095, bold: 1.05, fill: [26, 0.4], twin: 2,
    low: [[0.03, 0.78], [0.11, 0.66], [0.2, 0.52], [0.31, 0.38], [0.44, 0.28]],
  },
];

type G = CanvasRenderingContext2D;
type Mode = GlobalCompositeOperation;

export function paintMakeup(g: G, p: Pt[], b: Makeup) {
  const face = dist(p[234], p[454]);
  if (face < 24) return;
  const tone = TONES[b.tone] ?? TONES[0];
  const blush = CHEEKS_COLORS[b.cheek]?.rgb ?? tone.blush;
  const eyes = EYES.map((e) => eyeFrame(p, e));
  const roll = Math.atan2(p[263].y - p[33].y, p[263].x - p[33].x);
  const down = { x: Math.cos(roll + Math.PI / 2), y: Math.sin(roll + Math.PI / 2) };
  const right = { x: Math.cos(roll), y: Math.sin(roll) };
  const at = (o: Pt, x: number, y: number): Pt => ({ x: o.x + right.x * x * face + down.x * y * face, y: o.y + right.y * x * face + down.y * y * face });
  /** 고개를 돌리면 먼 쪽은 옅게 */
  const turn = [234, 454].map((i) => Math.min(1, (dist(p[i], p[1]) / face) * 2.4));

  // 얼굴 둘레만큼의 투명한 겹에 그린 다음 사진에 얹음
  const [x0, y0] = [Math.floor(Math.min(...OVAL.map((i) => p[i].x)) - face * 0.2), Math.floor(Math.min(...OVAL.map((i) => p[i].y)) - face * 0.2)];
  const [W, H] = [Math.ceil(Math.max(...OVAL.map((i) => p[i].x)) + face * 0.2) - x0, Math.ceil(Math.max(...OVAL.map((i) => p[i].y)) + face * 0.2) - y0];
  const holes = new Path2D();
  for (const e of eyes) {
    for (let i = 0; i <= 20; i++) holes[i ? "lineTo" : "moveTo"](...xy(onCurve(e.lid, i / 20)));
    for (let i = 20; i >= 0; i--) holes.lineTo(...xy(onCurve(e.low, i / 20)));
    holes.closePath();
  }
  const layer = (mode: Mode, paint: (q: G) => void, cut: "eyes" | "none" = "eyes") => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const q = c.getContext("2d");
    if (!q) return;
    q.translate(-x0, -y0);
    paint(q);
    if (cut === "eyes") {
      q.globalCompositeOperation = "destination-out";
      q.fill(holes);
    }
    g.save();
    g.globalCompositeOperation = mode;
    g.drawImage(c, x0, y0);
    g.restore();
  };

  // ---------- 윤곽 ----------
  if (b.contour)
    layer("multiply", (q) => {
      const a = 0.068 * b.contour;
      // 턱선과 광대 바깥
      [
        [127, 234, 93, 132, 58, 172, 136, 150, 149, 176],
        [356, 454, 323, 361, 288, 397, 365, 379, 378, 400],
      ].forEach((line, s) => soft(q, path(line.map((i) => p[i])), `rgba(146,94,76,${a * 1.25 * turn[s]})`, face * 0.075, face * 0.1));
      // 광대 아래 홈: 귀 앞에서 입꼬리 쪽으로
      [
        [234, 93, 187, 205],
        [454, 323, 411, 425],
      ].forEach(([ear, side, hollow, mouth], s) => {
        const from = mid(p[ear], p[side]);
        const to = lerp(p[hollow], p[mouth], 0.35);
        for (const [t, k] of [[0.62, 1], [1, 0.7]]) soft(q, path([from, lerp(from, to, t)]), `rgba(140,88,72,${a * k * turn[s]})`, face * 0.05, face * 0.065);
      });
      // 이마 끝
      soft(q, path([21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251].map((i) => p[i])), `rgba(146,94,76,${a * 0.6})`, face * 0.075, face * 0.08);
      // 얼굴 밖으로 나간 색은 가장자리를 흐리게 지움
      const m = document.createElement("canvas");
      m.width = W;
      m.height = H;
      const k = m.getContext("2d")!;
      k.translate(-x0, -y0);
      const heart = lerp(p[10], p[152], 0.5);
      soft(k, path(OVAL.map((i) => lerp(p[i], heart, 0.045)), true), "#000", face * 0.018);
      q.save();
      q.setTransform(1, 0, 0, 1, 0, 0);
      q.globalCompositeOperation = "destination-in";
      q.drawImage(m, 0, 0);
      q.restore();
      // 아랫입술 밑
      blob(q, p[18], face * 0.075, face * 0.026, roll, `140,84,72`, a * 1.3);
    });
  if (b.nose)
    layer("multiply", (q) => {
      const a = 0.098 * b.nose;
      [
        [55, 193, 122, 196, 198, 49, 48],
        [285, 417, 351, 419, 420, 279, 278],
      ].forEach(([brow, root, inner, bridge, side, wing, rim], s) => {
        // 눈썹 앞머리에서 콧대 옆으로 내려오는 C
        const top = lerp(p[brow], p[root], 0.35);
        soft(q, path([top, lerp(p[root], p[inner], 0.35)]), `rgba(138,90,76,${a * 1.15 * turn[s]})`, face * 0.034, face * 0.042);
        soft(q, path([lerp(p[root], p[inner], 0.3), lerp(p[bridge], p[side], 0.4), lerp(p[side], p[wing], 0.3)]), `rgba(138,90,76,${a * 0.85 * turn[s]})`, face * 0.02, face * 0.028);
        // 콧방울 위쪽 홈
        soft(q, path([lerp(p[side], p[wing], 0.55), lerp(p[wing], p[rim], 0.4)]), `rgba(138,86,74,${a * 0.8 * turn[s]})`, face * 0.016, face * 0.022);
      });
      // 코끝 아래: 짧고 오뚝해 보이게
      soft(q, path([lerp(p[44], p[1], 0.25), lerp(p[1], p[2], 0.55), lerp(p[274], p[1], 0.25)]), `rgba(140,86,74,${a * 0.9})`, face * 0.013, face * 0.018);
    });

  // ---------- 볼 ----------
  if (b.flush)
    for (const [mode, k] of [["multiply", 1], ["soft-light", 1.5]] as const)
      layer(mode, (q) => {
        eyes.forEach((e, s) => {
          // 눈 바로 밑에서 관자놀이 쪽으로 넓게
          const c = e.go(lerp(e.inner, e.outer, 0.72), 0, -e.w * 0.62);
          blob(q, c, e.w * 0.98, e.w * 0.44, roll + (s ? -0.16 : 0.16), blush, 0.07 * b.flush * k * turn[s]);
          blob(q, e.go(e.outer, e.w * 0.1, -e.w * 0.3), e.w * 0.5, e.w * 0.36, roll, blush, 0.036 * b.flush * k * turn[s]);
        });
        blob(q, lerp(p[4], p[1], 0.4), face * 0.062, face * 0.046, roll, blush, 0.034 * b.flush * k);
        blob(q, lerp(p[152], p[200], 0.45), face * 0.09, face * 0.04, roll, blush, 0.02 * b.flush * k);
      });

  // ---------- 눈두덩 ----------
  if (b.shadow) {
    layer("multiply", (q) => {
      eyes.forEach((e, s) => {
        const { w } = e;
        const lid = (h: number, from: number, to: number, wing: number) => {
          const pts: Pt[] = [];
          for (let i = 0; i <= 14; i++) pts.push(onCurve(e.lid, from + ((to - from) * i) / 14));
          for (let i = 14; i >= 0; i--) {
            const t = from + ((to - from) * i) / 14;
            pts.push(e.go(onCurve(e.lid, t), (1 - t) * wing * w, h * w * Math.sin(Math.PI * (0.2 + 0.72 * (1 - t))) ** 0.8));
          }
          return path(pts, true);
        };
        const a = 0.105 * b.shadow * (0.55 + 0.45 * turn[s]);
        soft(q, lid(0.3, 0, 0.94, 0.26), `rgba(${tone.shadow},${a})`, w * 0.11);
        soft(q, lid(0.19, 0, 0.8, 0.2), `rgba(${tone.shadow},${a * 0.8})`, w * 0.06);
        // 눈꼬리는 한 톤 깊게
        soft(q, lid(0.17, 0, 0.36, 0.28), `rgba(${tone.deep},${a * 0.9})`, w * 0.075);
        soft(q, path([e.go(e.outer, w * 0.04, 0), e.go(onCurve(e.low, 0.16), w * 0.02, -w * 0.045), e.go(onCurve(e.low, 0.42), 0, -w * 0.045)]), `rgba(${tone.shadow},${a * 0.95})`, w * 0.045, w * 0.07);
      });
    });
    // 쌍꺼풀이 접힌 자리의 옅은 그늘
    layer("multiply", (q) =>
      eyes.forEach((e, s) => {
        const fold = Array.from({ length: 12 }, (_, i) => {
          const t = 0.02 + (0.84 * i) / 11;
          return e.go(onCurve(e.lid, t), 0, e.w * (0.055 + 0.075 * Math.sin(Math.PI * Math.min(1, (1 - t) * 0.92 + 0.02))));
        });
        for (const [wide, k] of [[0.03, 0.05], [0.011, 0.075]]) soft(q, path(fold), `rgba(${tone.deep},${k * b.shadow * e.open * turn[s]})`, e.w * wide * 0.8, e.w * wide);
      }),
    );
    // 눈두덩 가운데 펄
    layer("screen", (q) => eyes.forEach((e) => blob(q, e.go(onCurve(e.lid, 0.5), 0, e.w * 0.1), e.w * 0.2, e.w * 0.055, roll, "255,226,218", 0.055 * b.shadow)));
  }

  // ---------- 밝히기 ----------
  if (b.high)
    layer("screen", (q) => {
      const c = "255,240,228";
      const a = 0.078 * b.high;
      blob(q, lerp(p[9], p[151], 0.6), face * 0.15, face * 0.1, roll, c, a * 0.85);
      soft(q, path([p[168], p[6], p[197], p[195]]), `rgba(${c},${a * 1.1})`, face * 0.017, face * 0.018);
      blob(q, lerp(p[5], p[4], 0.55), face * 0.034, face * 0.027, roll, "255,246,240", a * 1.35);
      blob(q, lerp(p[5], p[4], 0.45), face * 0.013, face * 0.017, roll, "255,250,246", a * 0.9);
      // 눈 밑 앞볼
      [
        [118, 101],
        [347, 330],
      ].forEach(([x, y], s) => blob(q, lerp(p[x], p[y], 0.6), face * 0.085, face * 0.06, roll + (s ? -0.5 : 0.5), c, a * 0.95 * turn[s]));
      blob(q, lerp(p[0], p[164], 0.35), face * 0.034, face * 0.012, roll, c, a * 1.6); // 인중 끝
      blob(q, lerp(p[200], p[199], 0.5), face * 0.05, face * 0.034, roll, c, a);
      // 눈썹 뼈
      [105, 334].forEach((i) => blob(q, at(p[i], 0, 0.055), face * 0.07, face * 0.016, roll, c, a * 0.7));
    });

  // ---------- 눈 밑 ----------
  if (b.under) {
    layer("multiply", (q) => {
      eyes.forEach((e, s) => {
        const { w } = e;
        const a = turn[s] * b.under;
        // 애굣살 아래 그늘
        const fold = Array.from({ length: 13 }, (_, i) => {
          const t = 0.1 + (0.78 * i) / 12;
          return e.go(onCurve(e.low, t), 0, -w * (0.1 + 0.13 * Math.sin(Math.PI * (0.1 + 0.8 * (i / 12)))));
        });
        soft(q, path(fold), `rgba(132,84,80,${0.085 * a})`, w * 0.03, w * 0.028);
      });
    });
    layer("screen", (q) => {
      eyes.forEach((e, s) => {
        const { w } = e;
        const band = Array.from({ length: 11 }, (_, i) => e.go(onCurve(e.low, 0.3 + 0.7 * (i / 10)), 0, -w * (0.055 + 0.035 * Math.sin((Math.PI * i) / 10))));
        soft(q, path(band), `rgba(255,248,250,${0.17 * b.under * turn[s]})`, w * 0.04, w * 0.1);
        // 눈 앞머리 C
        const c = [e.go(onCurve(e.lid, 0.9), -w * 0.05, w * 0.07), e.go(e.inner, -w * 0.09, 0), e.go(onCurve(e.low, 0.9), -w * 0.04, -w * 0.06)];
        soft(q, path(c), `rgba(255,248,250,${0.17 * b.under * turn[s]})`, w * 0.04, w * 0.06);
      });
    });
  }

  // ---------- 렌즈 (눈 안쪽에만) ----------
  if (b.lens && p.length > 477) {
    const m = document.createElement("canvas");
    m.width = W;
    m.height = H;
    const k = m.getContext("2d", { willReadFrequently: true });
    if (k) {
      k.translate(-x0, -y0);
      soft(k, holes, "#000", eyes[0].w * 0.012);
      const px = k.getImageData(0, 0, W, H).data;
      const inside = (x: number, y: number) => (x < x0 || y < y0 || x >= x0 + W || y >= y0 + H ? 0 : px[((y - y0) * W + x - x0) * 4 + 3] / 255);
      EYES.forEach((e, i) => {
        if (eyes[i].open < 0.2) return;
        const c = p[e.iris[0]];
        const r = e.iris.slice(1).reduce((n, v) => n + dist(p[v], c), 0) / 4;
        wearLens(g, b.iris, b.lens, c, r, eyes[i].up, inside);
      });
    }
  }
  // 라인이나 속눈썹이 있으면 눈알 위쪽에도 그늘이 짐
  if (b.liner || b.spike)
    layer(
      "multiply",
      (q) => {
        q.clip(holes);
        eyes.forEach((e) => {
          const edge = path(Array.from({ length: 12 }, (_, i) => onCurve(e.lid, i / 11)));
          const a = Math.min(0.5, 0.05 * (b.liner + b.spike)) * e.open;
          soft(q, edge, `rgba(52,36,40,${a})`, e.w * 0.035, e.w * 0.05);
          soft(q, edge, `rgba(40,26,30,${a * 0.9})`, e.w * 0.012, e.w * 0.018);
        });
      },
      "none",
    );

  // ---------- 아이라인 ----------
  if (b.liner || b.under > 2)
    layer("multiply", (q) => {
      eyes.forEach((e) => {
        const { w } = e;
        const k = b.liner;
        const lower = b.tail === 1;
        const tip = e.go(e.outer, w * (0.1 + 0.042 * k), w * (lower ? -0.012 * k : 0.03 + 0.022 * k));
        if (k) {
          const thick = (t: number) => w * (0.008 + 0.0085 * k * Math.sin(Math.PI * Math.min(1, 0.5 + t * 0.52)) ** 0.8);
          const line = new Path2D();
          for (let i = 0; i <= 18; i++) {
            const t = 0.97 - (0.97 * i) / 18;
            line[i ? "lineTo" : "moveTo"](...xy(e.go(onCurve(e.lid, t), 0, thick(t))));
          }
          const bend = e.go(e.outer, w * 0.06, w * (lower ? 0.018 + 0.004 * k : 0.03 + 0.012 * k));
          line.quadraticCurveTo(...xy(bend), ...xy(tip));
          const back = e.go(onCurve(e.low, 0.05), w * 0.03, -w * (0.004 + 0.004 * k));
          line.quadraticCurveTo(...xy(e.go(e.outer, w * 0.07, -w * (lower ? 0.02 + 0.006 * k : 0))), ...xy(back));
          for (let i = 0; i <= 18; i++) line.lineTo(...xy(onCurve(e.lid, (0.97 * i) / 18)));
          line.closePath();
          const ink = k < 3 ? "62,38,34" : k < 5 ? "38,24,25" : "24,15,17";
          soft(q, line, `rgba(${ink},${0.4 + 0.08 * k})`, w * 0.009);
          soft(q, line, `rgba(${ink},${0.16 + 0.03 * k})`, w * 0.026);
          // 꼬리 끝은 붓을 뗀 듯 옅게
          q.save();
          q.globalCompositeOperation = "destination-out";
          blob(q, tip, w * 0.11, w * 0.06, Math.atan2(tip.y - e.outer.y, tip.x - e.outer.x), "0,0,0", 0.62);
          q.restore();
          // 앞트임
          if (k > 3) soft(q, path([e.go(onCurve(e.lid, 0.97), 0, w * 0.008), e.go(e.inner, -w * 0.055, -w * 0.03), e.go(onCurve(e.low, 0.95), 0, -w * 0.008)]), `rgba(${ink},0.75)`, w * 0.008, w * 0.014);
        }
        // 눈물 모양 아랫선: 눈꼬리에서 살짝 떨어져 내려오다 사라짐
        if (b.under > 2 || k > 3) {
          const a = Math.max(b.under - 2, k - 3) / 3;
          const from = k ? tip : e.go(e.outer, w * 0.05, 0);
          for (let i = 0; i < 16; i++) {
            const pt = (n: number) => {
              const t = (n / 16) * 0.62;
              const o = e.go(onCurve(e.low, t), w * 0.05 * (1 - t / 0.62), -w * (0.028 + 0.03 * Math.sin(Math.PI * Math.min(1, t / 0.5))));
              return n < 3 ? lerp(lerp(from, o, 0.55), o, n / 3) : o;
            };
            const fade = 1 - i / 16;
            soft(q, path([pt(i), pt(i + 1)]), `rgba(40,26,26,${(0.32 + 0.4 * a) * fade})`, w * 0.012, w * (0.012 + 0.022 * a * fade));
          }
        }
      });
    });

  // ---------- 속눈썹 ----------
  if (b.spike) {
    const style = LASH[b.curl] ?? LASH[0];
    const draw = (q: G, shade: boolean) =>
      eyes.forEach((e, s) => {
        const { w, open } = e;
        if (w < 8) return;
        const noise = noiseAt(s + b.curl * 3);
        const lift = open * 2 - 1;
        const high = lift >= 0 ? 0.42 + 0.58 * lift : 0.55 * lift;
        const long = w * (0.115 + 0.031 * b.spike) * (0.75 + 0.25 * turn[s]);
        const raise = w * 0.0035 * b.liner;
        const thick = w * (0.0033 + 0.0003 * b.spike) * style.bold;
        const ink = (a: number) => (q.fillStyle = shade ? `rgba(70,40,40,${a * 0.5})` : `rgba(30,19,20,${a})`);
        /** 끝이 향하는 쪽. 눈꼬리로 갈수록 눕고 앞머리에서는 살짝 안으로 */
        const lean = (t: number) => -0.22 + 1.22 * Math.max(0, 1 - t) ** 1.7;
        /** 한 올: 처음엔 옆으로 눕다가 끝에서 말려 올라감 */
        const strand = (root: Pt, tip: Pt, x: number, len: number, half: number) => {
          const away = lerp(root, tip, 0.5);
          // 뿌리에서 바깥으로 배가 나왔다가 위로 말림
          hair(q, root, e.go(away, len * (0.1 + 0.13 * Math.abs(x)), -Math.sign(high) * len * (0.05 + 0.14 * Math.max(0, x))), tip, half);
        };
        const lid = (t: number) => (t < 0 ? e.go(onCurve(e.lid, 0), -t * w, -t * w * 0.2) : onCurve(e.lid, t));

        // 가닥: 넓게 시작한 여러 올이 끝에서만 모임
        style.peaks.forEach(([t, size, n], i) => {
          const x = lean(t);
          const len = long * size * (0.94 + noise(i + 5) * 0.12);
          // 끝을 눈꼬리 쪽으로 밀어서 한 방향으로 쓸린 모양 (천막처럼 서지 않게)
          const tip = e.go(lid(t - style.spread * (0.32 + noise(i + 70) * 0.22)), x * len, raise + high * len * (1 - 0.2 * Math.max(0, x)));
          for (let j = 0; j < n; j++) {
            const o = (j / (n - 1)) * 2 - 1; // -1 눈꼬리 쪽 ~ 1 앞머리 쪽
            const root = e.go(lid(t + o * style.spread * 0.5 + (noise(i * 13 + j) - 0.5) * 0.012), 0, raise);
            // 가운데 올이 가장 길고, 바깥 올은 중간에서 붙음
            const reach = 1 - Math.abs(o) ** 1.6 * (0.2 + noise(i * 7 + j + 50) * 0.24);
            const own = e.go(root, x * len * reach, high * len * reach * (1 - 0.2 * Math.max(0, x)));
            const end = lerp(own, lerp(root, tip, reach), 0.74 + noise(i * 5 + j + 90) * 0.18);
            ink(0.5 + noise(i * 3 + j + 30) * 0.4);
            strand(root, end, x, len * reach, thick * (0.8 + noise(j + i * 11) * 0.45));
          }
        });
        // 사이 잔털: 서로 엇갈리게
        const [m, short] = style.fill;
        for (let i = 0; i < m; i++) {
          const t = 0.01 + ((i + noise(i + 200) * 0.8) / m) * 0.9;
          const len = long * short * (0.55 + 0.55 * Math.sin(Math.PI * Math.min(1, 0.22 + (1 - t) * 0.72))) * (0.72 + noise(i + 230) * 0.5);
          const x = lean(t) + (noise(i + 260) - 0.5) * 0.5;
          const root = e.go(lid(t), 0, raise);
          ink(0.34 + noise(i + 290) * 0.3);
          strand(root, e.go(root, x * len, high * len), x, len, thick * 0.72);
        }
        // 아래: 옆으로 나갔다가 떨어지는 활 모양 두세 올씩
        if (open > 0.3)
          style.low.forEach(([t, size], i) => {
            const x = 0.95 - t * 1.75;
            const len = long * size * (0.86 + noise(i + 320) * 0.28);
            for (let j = 0; j < style.twin; j++) {
              const root = e.go(onCurve(e.low, t + (j - (style.twin - 1) / 2) * (0.022 + noise(i + 350) * 0.02)), 0, -w * 0.006);
              const k = 1 - j * (0.12 + noise(i + j + 380) * 0.2);
              const [dx, dy] = [(x + (noise(i + 410) - 0.5) * 0.5) * len, -len * (0.78 + noise(i + 440) * 0.2)];
              // 두세 올이 끝에서 만남
              const end = lerp(e.go(root, dx * k, dy * k), e.go(onCurve(e.low, t), dx * k, dy * k), 0.8);
              ink((0.3 + b.spike * 0.055) * (1 - j * 0.14));
              hair(q, root, e.go(root, dx * k * 0.86, dy * k * 0.22), end, thick * 0.7);
            }
          });
      });
    // 눈두덩에 비친 옅은 그림자 -> 속눈썹. 곱하기로 얹어 피부색이 배어 나오게
    const w = eyes[0].w;
    g.save();
    g.translate(down.x * w * 0.012, down.y * w * 0.012);
    g.globalAlpha = 0.5;
    layer("multiply", (q) => draw(q, true));
    g.restore();
    layer("multiply", (q) => draw(q, false), "none");
    g.save();
    g.globalAlpha = 0.35;
    layer("source-over", (q) => draw(q, false), "none");
    g.restore();
  }

  // ---------- 눈썹 결 ----------
  if (b.brow)
    layer("multiply", (q) =>
      [
        [[70, 63, 105, 66, 107], [46, 53, 52, 65, 55]],
        [[300, 293, 334, 296, 336], [276, 283, 282, 295, 285]],
      ].forEach(([hi, lo], s) => {
        const [top, low] = [hi.map((i) => p[i]), lo.map((i) => p[i])];
        const wide = dist(top[0], top[4]);
        const e = eyes[s];
        const noise = noiseAt(s + 40);
        const mean = Array.from({ length: 9 }, (_, i) => lerp(onCurve(top, 0.04 + i * 0.105), onCurve(low, 0.04 + i * 0.105), 0.5));
        soft(q, path(mean), `rgba(${tone.rim},${0.035 * b.brow * turn[s]})`, wide * 0.05, wide * 0.05);
        const n = 30 + b.brow * 8;
        for (let i = 0; i < n; i++) {
          const t = 0.03 + ((i + noise(i)) / n) * 0.92; // 0 꼬리 ~ 1 앞머리
          const root = lerp(onCurve(low, t), onCurve(top, t), 0.38 + noise(i + 60) * 0.42);
          const len = wide * (0.075 + noise(i + 90) * 0.05) * (0.7 + 0.3 * Math.sin(Math.PI * t));
          // 앞머리는 서고, 꼬리로 갈수록 누움
          const [x, y] = [0.5 + 0.5 * (1 - t) ** 0.5 + (noise(i + 150) - 0.5) * 0.3, 0.8 * t ** 1.8 - 0.3 * (1 - t) ** 2 + (noise(i + 180) - 0.5) * 0.24];
          q.fillStyle = `rgba(92,62,52,${(0.07 + 0.055 * b.brow) * (0.4 + noise(i + 120) * 0.7) * turn[s]})`;
          hair(q, root, e.go(root, x * len * 0.45, y * len * 0.62), e.go(root, x * len, y * len), wide * 0.0055);
        }
      }),
    );

  // ---------- 점 ----------
  if (b.mole) {
    const e = eyes[1];
    const spot = [e.go(e.outer, -e.w * 0.08, -e.w * 0.36), lerp(p[279], p[425], 0.4), at(p[291], 0.035, 0.05)][b.mole - 1];
    if (spot)
      layer("multiply", (q) => {
        blob(q, spot, face * 0.0085, face * 0.0078, 0.6, "112,72,60", 0.6);
        blob(q, spot, face * 0.0055, face * 0.005, 0.2, "84,52,46", 0.6);
      });
  }

  // ---------- 입술 ----------
  if (b.plump) {
    const c = lerp(p[13], p[14], 0.5);
    const grow = 1 + 0.028 * b.plump;
    const out = LIP_OUT.map((i) => {
      const [dx, dy] = [p[i].x - c.x, p[i].y - c.y];
      const v = dx * down.x + dy * down.y; // 위아래로만 부풀림
      return { x: p[i].x + down.x * v * (grow - 1) * 1.5, y: p[i].y + down.y * v * (grow - 1) * 1.5 };
    });
    const lips = path(out, true);
    lips.addPath(path(LIP_IN.map((i) => p[i]), true));
    const wide = dist(p[61], p[291]);
    const [up, low] = [lerp(p[0], p[13], 0.55), lerp(p[14], p[17], 0.42)];
    const thin = Math.max(face * 0.012, dist(p[14], p[17]));
    // 입 안은 비움
    const inner = (q: G) => {
      q.globalCompositeOperation = "destination-out";
      q.fill(path(LIP_IN.map((i) => p[i]), true));
    };
    layer(
      "multiply",
      (q) => {
        soft(q, lips, `rgba(${tone.lip},${0.062 * b.plump})`, face * 0.02, 0, "evenodd");
        // 라인: 산과 아랫입술 가운데, 입꼬리만
        soft(q, path([out[3], out[4], out[5], out[6], out[7]]), `rgba(${tone.rim},${0.07 * b.plump})`, face * 0.008, face * 0.009);
        soft(q, path([out[16], out[15], out[14]]), `rgba(${tone.rim},${0.08 * b.plump})`, face * 0.01, face * 0.012);
        for (const i of [0, 10]) blob(q, lerp(out[i], c, 0.08), wide * 0.09, wide * 0.045, roll, tone.rim, 0.075 * b.plump);
        // 가운데부터 번지는 물든 색
        blob(q, up, wide * 0.2, thin * 0.5, roll, tone.lip, 0.12 * b.plump);
        blob(q, low, wide * 0.25, thin * 0.62, roll, tone.lip, 0.12 * b.plump);
        inner(q);
      },
      "none",
    );
    // 물광: 원래 밝은 자리를 더 밝히고, 그 위에 입술 주름에 끊긴 빛
    shine(g, out, LIP_IN.map((i) => p[i]), b.plump, face);
    layer(
      "screen",
      (q) => {
        q.save();
        q.clip(path(out, true));
        const a = 0.1 * b.plump;
        blob(q, lerp(p[14], p[17], 0.5), wide * 0.23, thin * 0.36, roll, "255,232,232", a * 0.55);
        const noise = noiseAt(7);
        const n = 26;
        for (let i = 0; i < n; i++) {
          const x = (i / (n - 1)) * 2 - 1;
          const k = (1 - Math.abs(x) ** 1.5) * smoothstep(0.3, 0.75, noise(i)) * (0.55 + 0.45 * noise(i + 30));
          const m = lerp(p[14], p[17], 0.36 + 0.07 * (noise(i + 60) - 0.5) - 0.05 * x * x);
          const o = { x: m.x + right.x * x * wide * 0.17, y: m.y + right.y * x * wide * 0.17 };
          blob(q, o, wide * (0.007 + 0.007 * noise(i + 90)), thin * (0.07 + 0.09 * noise(i + 120)), roll, "255,250,250", Math.min(0.9, a * 1.9 * k));
        }
        for (const i of [37, 267]) blob(q, lerp(p[i], p[13], 0.3), wide * 0.05, thin * 0.07, roll + (i === 37 ? -0.3 : 0.3), "255,246,246", a * 0.75);
        inner(q);
        q.restore();
      },
      "none",
    );
  }
}

const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 입술 안에서 둘레보다 밝은 곳만 더 밝게: 진짜 윤기가 있던 자리가 살아남 */
function shine(g: G, out: Pt[], hole: Pt[], level: number, face: number) {
  const [x0, y0] = [Math.max(0, Math.floor(Math.min(...out.map((v) => v.x)))), Math.max(0, Math.floor(Math.min(...out.map((v) => v.y))))];
  const w = Math.min(g.canvas.width, Math.ceil(Math.max(...out.map((v) => v.x)))) - x0;
  const h = Math.min(g.canvas.height, Math.ceil(Math.max(...out.map((v) => v.y)))) - y0;
  if (w < 6 || h < 4) return;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const q = c.getContext("2d", { willReadFrequently: true });
  if (!q) return;
  q.translate(-x0, -y0);
  soft(q, path(out, true), "#000", face * 0.006);
  q.globalCompositeOperation = "destination-out";
  q.fill(path(hole, true));
  const mask = q.getImageData(0, 0, w, h).data;
  const img = g.getImageData(x0, y0, w, h);
  const px = img.data;
  const lum = new Float32Array(w * h);
  let [sum, n] = [0, 0];
  for (let i = 0; i < w * h; i++) {
    lum[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255;
    if (mask[i * 4 + 3] > 200) {
      sum += lum[i];
      n++;
    }
  }
  if (!n) return;
  const mean = sum / n;
  for (let i = 0; i < w * h; i++) {
    const k = Math.max(0, lum[i] - mean - 0.03) * level * 0.34 * (mask[i * 4 + 3] / 255);
    if (k > 0.002) for (let j = 0; j < 3; j++) px[i * 4 + j] += (255 - px[i * 4 + j]) * Math.min(0.7, k * 2);
  }
  g.putImageData(img, x0, y0);
}

// ---------- 붓 ----------
const xy = (q: Pt): [number, number] => [q.x, q.y];
const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
/** 점을 부드럽게 이은 길 */
function path(q: Pt[], closed = false) {
  const d = new Path2D();
  if (closed || q.length < 3) {
    q.forEach((v, i) => d[i ? "lineTo" : "moveTo"](v.x, v.y));
    if (closed) d.closePath();
    return d;
  }
  const n = (q.length - 1) * 6;
  for (let i = 0; i <= n; i++) d[i ? "lineTo" : "moveTo"](...xy(onCurve(q, i / n)));
  return d;
}
/** 가운데가 진하고 가장자리로 사라지는 타원 */
function blob(q: G, c: Pt, rx: number, ry: number, rot: number, rgb: string, a: number) {
  if (rx <= 0 || ry <= 0) return;
  q.save();
  q.translate(c.x, c.y);
  q.rotate(rot);
  q.scale(1, ry / rx);
  const d = q.createRadialGradient(0, 0, 0, 0, 0, rx);
  [1, 0.86, 0.55, 0.2, 0].forEach((k, i) => d.addColorStop(i / 4, `rgba(${rgb},${Math.min(1, a) * k})`));
  q.fillStyle = d;
  q.fillRect(-rx, -rx, rx * 2, rx * 2);
  q.restore();
}
/** 가장자리가 번진 모양. width 가 있으면 선 */
function soft(q: G, d: Path2D, color: string, blur: number, width = 0, rule: CanvasFillRule = "nonzero") {
  const far = 9999;
  q.save();
  // 그림자 위치는 변환을 따르지 않아서, 모양만 화면 밖으로 옮기고 그림자를 제자리에
  q.shadowOffsetX = far;
  q.shadowBlur = Math.max(0.6, blur * 2);
  q.shadowColor = color;
  q.translate(-far, 0);
  q.fillStyle = q.strokeStyle = "#000";
  q.lineCap = q.lineJoin = "round";
  if (width) {
    q.lineWidth = width;
    q.stroke(d);
  } else q.fill(d, rule);
  q.restore();
}
