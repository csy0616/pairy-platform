// 얼굴 윤곽 줄이기: 갸름하게(턱) · 광대 축소 · 얼굴 작게
//   점 몇 개를 당기지 않고, 윤곽선 전체를 따라 한 번에 옮김. 눈 · 코 · 입 둘레는 거의 그대로라 턱만 뾰족해지지 않음

import { dist, type Pt } from "./face-geo";

export type Shape = { slim: number; bone: number; small: number }; // 각 0~5
type Box = { x0: number; y0: number; x1: number; y1: number };

// 관자놀이 -> 턱 끝. 한쪽 얼굴의 둘레
const SIDES = [
  [127, 234, 93, 132, 58, 172, 136, 150, 149, 176, 148],
  [356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377],
];
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// v: 미간 0, 턱 끝 1
/** 턱선에서 가장 많이, 턱 끝은 절반만 (뾰족해지지 않게) */
export const jawAt = (v: number) => smooth(0.2, 0.7, v) * (1 - 0.55 * smooth(0.78, 1.05, v)) * (1 - smooth(1.08, 1.5, v));
/** 광대: 눈 아래가 가장 많고, 관자놀이와 볼까지 완만하게 이어짐 (움푹 파이지 않게) */
export const boneAt = (v: number) => Math.exp(-(((v - 0.26) / (v < 0.26 ? 0.5 : 0.4)) ** 2));
/** 가운데는 0, 윤곽선에서 1, 얼굴 밖으로 갈수록 다시 0 */
const reach = (t: number) => (t < 1 ? smooth(0, 1, t) : 1 - smooth(1, 1.8, t));

/**
 * 줄인 뒤의 자리 -> 원래 사진의 자리 (map), 원래 자리 -> 줄인 뒤의 자리 (move). 바꿀 것이 없으면 null
 */
export function faceShape(p: Pt[], s: Shape, size: { width: number; height: number }): { map: (x: number, y: number) => Pt; move: (q: Pt) => Pt; box: Box; margin: number } | null {
  if (!s.slim && !s.bone && !s.small) return null;
  const [o, chin] = [p[168], p[152]];
  const L = dist(o, chin);
  const faceW = dist(p[234], p[454]);
  if (L < 12 || faceW < 24) return null;
  const down = { x: (chin.x - o.x) / L, y: (chin.y - o.y) / L };
  let right = { x: down.y, y: -down.x };
  if ((p[454].x - p[234].x) * right.x + (p[454].y - p[234].y) * right.y < 0) right = { x: -right.x, y: -right.y };
  const uv = (x: number, y: number) => ({ u: (x - o.x) * right.x + (y - o.y) * right.y, v: ((x - o.x) * down.x + (y - o.y) * down.y) / L });
  // 높이마다 가운데에서 윤곽선까지의 거리. 옆을 보면 좌우가 다름
  const least = faceW * 0.16;
  const half = SIDES.map((side, k) => {
    const pts = side.map((i) => uv(p[i].x, p[i].y)).map(({ u, v }) => [v, Math.max(least, k ? u : -u)]).sort((a, b) => a[0] - b[0]);
    return (v: number) => {
      if (v <= pts[0][0]) return pts[0][1];
      for (let i = 1; i < pts.length; i++)
        if (v <= pts[i][0]) {
          const [a, b] = [pts[i - 1], pts[i]];
          return a[1] + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0] || 1);
        }
      return pts[pts.length - 1][1];
    };
  });
  const wide = Math.max(half[0](0.25), half[1](0.25));
  const [ea, eb, ev] = [wide * 1.25, L * 1.2, 0.05]; // 머리까지 감싸는 타원
  const k = s.small * 0.02;
  // 줄이는 중심. 머리가 사진 끝에 닿아 있으면 그쪽 끝을 붙잡고 줄임 (밖에서 가져올 것이 없으므로)
  const hub = { x: o.x + down.x * ev * L, y: o.y + down.y * ev * L };
  const hold = (c: number, r: number, end: number) => {
    const [near, far] = [1 - smooth(0, r * 0.4, c - r), 1 - smooth(0, r * 0.4, end - c - r)];
    return near > far ? c * (1 - near + far) : c + (end - c) * (far - near);
  };
  hub.x = hold(hub.x, ea, size.width - 1);
  hub.y = hold(hub.y, eb, size.height - 1);

  const map = (x: number, y: number): Pt => {
    let { u, v } = uv(x, y);
    if (k) {
      const w = k * (1 - smooth(1, 1.95, Math.hypot(u / ea, ((v - ev) * L) / eb)));
      ({ u, v } = uv(x + (x - hub.x) * w, y + (y - hub.y) * w));
    }
    if (s.slim || s.bone) {
      const side = u < 0 ? 0 : 1;
      const h = half[side](v);
      const turn = Math.min(1, half[side](0.25) / (faceW * 0.42)); // 옆얼굴의 먼 쪽은 덜
      const a = faceW * 0.5 * turn * (s.slim * 0.021 * jawAt(v) + (s.bone * 0.017 + s.slim * 0.003) * boneAt(v));
      u += (side ? 1 : -1) * Math.min(a, h * 0.24) * reach(Math.abs(u) / h);
    }
    const to = { x: o.x + right.x * u + down.x * v * L, y: o.y + right.y * u + down.y * v * L };
    // 사진 끝에서는 그대로. 밖에서 가져올 것이 없어 번진 띠가 생기지 않게
    const w = smooth(0, faceW * 0.12, Math.min(x, y, size.width - 1 - x, size.height - 1 - y));
    return { x: x + (to.x - x) * w, y: y + (to.y - y) * w };
  };
  const move = (q: Pt): Pt => {
    let [x, y] = [q.x, q.y];
    for (let i = 0; i < 8; i++) {
      const m = map(x, y);
      x -= m.x - q.x;
      y -= m.y - q.y;
    }
    return { x, y };
  };
  const [ru, top, low] = k ? [Math.max(ea * 1.95, wide * 1.8), ev - (eb / L) * 1.95, ev + (eb / L) * 1.95] : [wide * 1.8, -0.9, 1.5];
  const xs = [-ru, ru].flatMap((u) => [top, low].map((v) => ({ x: o.x + right.x * u + down.x * v * L, y: o.y + right.y * u + down.y * v * L })));
  return {
    map,
    move,
    margin: faceW * 0.16,
    box: { x0: Math.min(...xs.map((q) => q.x)), y0: Math.min(...xs.map((q) => q.y)), x1: Math.max(...xs.map((q) => q.x)), y1: Math.max(...xs.map((q) => q.y)) },
  };
}

/** 상자 안의 픽셀을 map 이 가리키는 자리에서 가져와 다시 그림 (양선형 보간) */
export function warpBox(img: ImageData, box: Box, margin: number, map: (x: number, y: number) => Pt) {
  const { width: W, height: H, data } = img;
  const [x0, y0, x1, y1] = [Math.max(0, Math.floor(box.x0)), Math.max(0, Math.floor(box.y0)), Math.min(W - 1, Math.ceil(box.x1)), Math.min(H - 1, Math.ceil(box.y1))];
  if (x1 <= x0 || y1 <= y0) return;
  const top = Math.max(0, Math.floor(y0 - margin));
  const rows = Math.min(H, Math.ceil(y1 + margin) + 1) - top;
  const src = data.slice(top * W * 4, (top + rows) * W * 4);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const s = map(x, y);
      if (Math.abs(s.x - x) + Math.abs(s.y - y) < 0.02) continue;
      const sx = Math.min(W - 1.001, Math.max(0, s.x));
      const sy = Math.min(rows - 1.001, Math.max(0, s.y - top));
      const ix = sx | 0;
      const iy = sy | 0;
      const fx = sx - ix;
      const fy = sy - iy;
      const a = (iy * W + ix) * 4;
      const b = a + W * 4;
      const q = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) data[q + c] = (src[a + c] * (1 - fx) + src[a + 4 + c] * fx) * (1 - fy) + (src[b + c] * (1 - fx) + src[b + 4 + c] * fx) * fy;
    }
}
