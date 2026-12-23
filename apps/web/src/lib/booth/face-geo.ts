// 얼굴 점(MediaPipe 478개)으로 자리를 잡는 도구. 보정과 메이크업이 같이 씀

export type Pt = { x: number; y: number };
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// MediaPipe 얼굴 점 번호
export const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
export const EYES = [
  { outer: 33, inner: 133, lid: [33, 246, 161, 160, 159, 158, 157, 173, 133], low: [33, 7, 163, 144, 145, 153, 154, 155, 133], iris: [468, 469, 470, 471, 472] },
  { outer: 263, inner: 362, lid: [263, 466, 388, 387, 386, 385, 384, 398, 362], low: [263, 249, 390, 373, 374, 380, 381, 382, 362], iris: [473, 474, 475, 476, 477] },
];
export const JAW = [
  [172, 136, 150],
  [397, 365, 379],
];
export const NOSE = 1;
export const LIP_OUT = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
export const LIP_IN = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
export const CHEEKS = [
  [50, 234],
  [280, 454],
];

/** 점 사이를 부드럽게 잇는 곡선 위의 자리. t 는 0~1 */
export function onCurve(q: Pt[], t: number): Pt {
  const f = Math.min(q.length - 1.0001, Math.max(0, t * (q.length - 1)));
  const i = Math.floor(f);
  const u = f - i;
  const [a, b, c, d] = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(q.length - 1, i + 2)]];
  const at = (k: "x" | "y") => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3);
  return { x: at("x"), y: at("y") };
}
/** 털 한 올: 뿌리는 도톰하고 끝은 뾰족하게 */
export function hair(g: CanvasRenderingContext2D, root: Pt, bend: Pt, tip: Pt, half: number) {
  const d = Math.hypot(bend.x - root.x, bend.y - root.y) || 1;
  const n = { x: (-(bend.y - root.y) / d) * half, y: ((bend.x - root.x) / d) * half };
  g.beginPath();
  g.moveTo(root.x + n.x, root.y + n.y);
  g.quadraticCurveTo(bend.x + n.x * 0.75, bend.y + n.y * 0.75, tip.x, tip.y);
  g.quadraticCurveTo(bend.x - n.x * 0.75, bend.y - n.y * 0.75, root.x - n.x, root.y - n.y);
  g.fill();
}

export type Eye = (typeof EYES)[number];
/** 눈 하나의 자리와 방향. out = 눈꼬리 쪽, up = 눈썹 쪽 */
export function eyeFrame(p: Pt[], e: Eye) {
  const [outer, inner] = [p[e.outer], p[e.inner]];
  const w = dist(outer, inner);
  const lid = e.lid.map((i) => p[i]);
  const low = e.low.map((i) => p[i]);
  const out = { x: (outer.x - inner.x) / (w || 1), y: (outer.y - inner.y) / (w || 1) };
  let up = { x: -out.y, y: out.x };
  if (up.x * (p[10].x - p[152].x) + up.y * (p[10].y - p[152].y) < 0) up = { x: -up.x, y: -up.y };
  const [a, b] = [onCurve(lid, 0.5), onCurve(low, 0.5)];
  return {
    outer,
    inner,
    w,
    lid,
    low,
    out,
    up,
    open: Math.min(1, Math.max(0, (dist(a, b) / (w || 1) - 0.1) / 0.12)), // 0 = 감음
    go: (o: Pt, x: number, y: number): Pt => ({ x: o.x + out.x * x + up.x * y, y: o.y + out.y * x + up.y * y }),
  };
}
/** 같은 자리면 늘 같은 0~1 */
export const noiseAt = (side: number) => (i: number) => {
  const v = Math.sin((i + 1) * 12.9898 + side * 4.1) * 43758.5453;
  return v - Math.floor(v);
};

// 얼굴 점은 이마 중간까지만 있음 -> 머리카락이 시작되는 곳까지 둘레를 올림
const BROW_TOP = [21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251];
/**
 * 이마 둘레 점을 피부색이 이어지는 데까지 위로 옮긴 새 점들.
 * 앞머리가 덮고 있으면 바로 멈춤. 옆 점과 고르게 맞춰서 울퉁불퉁하지 않음
 */
export function withForehead(img: ImageData, p: Pt[]): Pt[] {
  const { width: W, height: H, data } = img;
  const face = dist(p[234], p[454]);
  if (face < 24) return p;
  const d = dist(p[10], p[152]) || 1;
  const up = { x: (p[10].x - p[152].x) / d, y: (p[10].y - p[152].y) / d };
  const s = Math.max(1, Math.round(face * 0.008));
  /** 둘레 몇 칸의 평균: [밝기, 붉은 정도, 노란 정도] */
  const look = (x: number, y: number) => {
    let [r, g, b, n] = [0, 0, 0, 0];
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const [u, v] = [Math.round(x + i * s), Math.round(y + j * s)];
        if (u < 0 || v < 0 || u >= W || v >= H) continue;
        const o = (v * W + u) * 4;
        r += data[o];
        g += data[o + 1];
        b += data[o + 2];
        n++;
      }
    if (!n) return null;
    const l = (r + g + b) / n + 1;
    return [l / 765, (r / n / l) * 3, (b / n / l) * 3];
  };
  // 기준 피부색: 눈썹 사이 위쪽
  const skin = look(p[151].x, p[151].y);
  if (!skin) return p;
  const step = face * 0.012;
  const most = Math.round((face * 0.34) / step);
  const far = BROW_TOP.map((i) => {
    let miss = 0;
    let last = 0;
    for (let k = -2; k <= most; k++) {
      const c = look(p[i].x + up.x * step * k, p[i].y + up.y * step * k);
      const same = c && c[0] > skin[0] * 0.66 && c[0] < skin[0] * 1.45 && Math.abs(c[1] - skin[1]) < 0.13 && Math.abs(c[2] - skin[2]) < 0.13;
      if (same) {
        last = Math.max(0, k);
        miss = 0;
      } else if (++miss > 2) break; // 머리카락 한두 올은 건너뜀
    }
    return last * step;
  });
  const q = p.slice();
  BROW_TOP.forEach((i, n) => {
    const near = [far[Math.max(0, n - 1)], far[n], far[Math.min(far.length - 1, n + 1)]].sort((a, b) => a - b);
    const side = Math.sin((Math.PI * (n + 0.5)) / BROW_TOP.length); // 옆머리 쪽은 덜 올림
    const k = (near[0] * 0.35 + near[1] * 0.65) * (0.35 + 0.65 * side);
    q[i] = { x: p[i].x + up.x * k, y: p[i].y + up.y * k };
  });
  return q;
}
