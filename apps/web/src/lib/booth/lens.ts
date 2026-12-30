// =============================================================
//  컬러 렌즈: 무늬를 직접 계산해서 만들고(사진이나 제품 그림 없음), 눈동자에 끼움
//   - 원래 눈의 밝기를 그대로 살려서 윗눈꺼풀 그늘과 눈빛이 렌즈 위로 비침
// =============================================================

import { noiseAt, type Pt } from "./face-geo";

type Rgb = [number, number, number];
/**
 * rim 테두리 · main 바탕 · light 안쪽 결 · ring 테두리 두께(0~1) · fray 결이 테두리를 파고드는 정도 · hole 비워 둔 동공 크기
 * fleck 짧은 점무늬 · glow 아래쪽이 빛나는 렌즈
 */
type Design = { label: string; rim: Rgb; main: Rgb; light: Rgb; ring: number; fray: number; hole: number; fleck?: number; glow?: boolean };
// 저장된 번호로 고르므로 순서를 바꾸지 않음. 새 렌즈는 뒤에 붙임
export const LENSES: Design[] = [
  { label: "브라운", rim: [58, 34, 24], main: [134, 86, 54], light: [196, 142, 92], ring: 0.2, fray: 0.5, hole: 0.36 },
  { label: "그레이", rim: [48, 46, 52], main: [118, 118, 126], light: [186, 186, 192], ring: 0.22, fray: 0.45, hole: 0.36 },
  { label: "올리브", rim: [48, 44, 32], main: [112, 108, 78], light: [172, 164, 124], ring: 0.2, fray: 0.55, hole: 0.38, fleck: 0.6 },
  { label: "초코", rim: [36, 20, 18], main: [84, 50, 40], light: [130, 84, 64], ring: 0.3, fray: 0.3, hole: 0.4 },
  { label: "헤이즐", rim: [74, 46, 28], main: [146, 108, 76], light: [196, 162, 122], ring: 0.16, fray: 0.7, hole: 0.38 },
  { label: "블랙링", rim: [18, 15, 18], main: [44, 36, 38], light: [84, 70, 70], ring: 0.42, fray: 0.55, hole: 0.5 },
  { label: "애쉬", rim: [66, 58, 60], main: [146, 132, 132], light: [206, 194, 192], ring: 0.2, fray: 0.35, hole: 0.34, fleck: 0.9 },
  { label: "블루", rim: [34, 54, 78], main: [98, 126, 152], light: [170, 194, 210], ring: 0.22, fray: 0.5, hole: 0.36 },
  { label: "아쿠아", rim: [26, 66, 72], main: [84, 156, 156], light: [166, 214, 204], ring: 0.2, fray: 0.65, hole: 0.38 },
  { label: "핑크", rim: [86, 58, 68], main: [158, 122, 130], light: [208, 182, 186], ring: 0.22, fray: 0.6, hole: 0.38 },
  { label: "라벤더", rim: [62, 50, 92], main: [140, 124, 176], light: [200, 188, 222], ring: 0.2, fray: 0.5, hole: 0.36 },
  { label: "글로우", rim: [16, 13, 20], main: [62, 50, 78], light: [206, 190, 232], ring: 0.36, fray: 0.4, hole: 0.42, glow: true },
];

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 한 바퀴 돌면 이어지는 부드러운 잡음 */
function ringNoise(n: number, seed: number) {
  const r = noiseAt(seed);
  const v = Array.from({ length: n }, (_, i) => r(i));
  return (turn: number) => {
    const f = (((turn % 1) + 1) % 1) * n;
    const i = Math.floor(f);
    return mix(v[i % n], v[(i + 1) % n], smooth(0, 1, f - i));
  };
}

const SIZE = 256;
const made = new Map<number, ImageData>();
/** 렌즈 한 장 (동공 자리는 비어 있음) */
export function lensTexture(id: number): ImageData {
  const d = LENSES[id] ?? LENSES[0];
  const old = made.get(id);
  if (old) return old;
  const img = new ImageData(SIZE, SIZE);
  // 굵은 결 · 중간 결 · 가는 결. 반지름에 따라 조금씩 휘어서 우산살처럼 보이지 않게
  const [wide, mid, thin, edge, inner, bend, spot] = [ringNoise(17, id + 1), ringNoise(53, id + 21), ringNoise(131, id + 41), ringNoise(71, id + 61), ringNoise(43, id + 81), ringNoise(9, id + 101), ringNoise(37, id + 121)];
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const [u, v] = [((x + 0.5) / SIZE) * 2 - 1, ((y + 0.5) / SIZE) * 2 - 1];
      const r = Math.hypot(u, v);
      if (r > 1) continue;
      const turn = Math.atan2(v, u) / (Math.PI * 2) + (bend(Math.atan2(v, u) / (Math.PI * 2)) - 0.5) * 0.03 * r;
      const f = wide(turn + r * 0.012) * 0.3 + mid(turn - r * 0.016) * 0.42 + thin(turn) * 0.28;
      // 테두리: 결을 따라 들쭉날쭉하게 안으로 번짐
      const from = 1 - d.ring - (edge(turn) * 0.6 + mid(turn) * 0.4) * d.fray * 0.34;
      const rim = smooth(from - 0.06, from + d.ring * 0.75 + 0.06, r);
      // 동공 가까이의 밝은 고리
      const near = 1 - smooth(d.hole, d.hole + 0.4, r + (inner(turn) - 0.5) * 0.2);
      let k = Math.min(1, Math.max(0, (f - 0.28) * 1.5 * (0.55 + near * 0.6)));
      let shade = 0.86 + f * 0.3;
      if (d.fleck) {
        // 길쭉한 물방울 모양이 길이와 자리를 달리하며 흩어짐
        const s = smooth(0.58, 0.82, spot(turn)) * smooth(0, 0.14, 0.05 + wide(turn + 0.3) * 0.13 - Math.abs(r - 0.6 - (mid(turn + 0.5) - 0.5) * 0.3));
        shade *= 1 - s * d.fleck * 0.42;
      }
      if (d.glow) {
        // 아래쪽 초승달만 환하고 위는 어둠
        const low = smooth(-0.15, 0.75, v) * smooth(d.hole - 0.04, d.hole + 0.16, r) * (1 - smooth(0.7, 0.93, r));
        k = Math.min(1, low * (0.45 + f * 0.95));
        shade = 0.5 + low * 0.75;
      }
      const o = (y * SIZE + x) * 4;
      for (let c = 0; c < 3; c++) img.data[o + c] = mix(mix(d.main[c], d.light[c], k) * shade, d.rim[c], rim * 0.94);
      const hole = d.hole + (inner(turn) * 0.6 + thin(turn) * 0.4 - 0.5) * 0.2;
      img.data[o + 3] = 255 * smooth(hole - 0.07, hole + 0.1, r) * (1 - smooth(0.84, 1, r));
    }
  made.set(id, img);
  return img;
}

const chips = new Map<number, string>();
/** 고르는 화면에 보일 작은 그림 */
export function lensChip(id: number) {
  const old = chips.get(id);
  if (old) return old;
  const [c, t] = [document.createElement("canvas"), document.createElement("canvas")];
  t.width = t.height = SIZE;
  t.getContext("2d")!.putImageData(lensTexture(id), 0, 0);
  c.width = c.height = 112;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0d0a0c";
  g.beginPath();
  g.arc(56, 56, 40, 0, 7);
  g.fill();
  g.drawImage(t, 2, 2, 108, 108);
  const url = c.toDataURL();
  chips.set(id, url);
  return url;
}

/**
 * 눈동자 하나에 렌즈 끼우기. mask 는 눈 안쪽(0~1), up 은 눈썹 쪽 방향
 */
export function wearLens(g: CanvasRenderingContext2D, id: number, level: number, c: Pt, iris: number, up: Pt, mask: (x: number, y: number) => number) {
  const r = iris * (1.03 + level * 0.022);
  const [x0, y0] = [Math.max(0, Math.floor(c.x - r)), Math.max(0, Math.floor(c.y - r))];
  const w = Math.min(g.canvas.width, Math.ceil(c.x + r)) - x0;
  const h = Math.min(g.canvas.height, Math.ceil(c.y + r)) - y0;
  if (w < 4 || h < 4) return;
  const img = g.getImageData(x0, y0, w, h);
  const px = img.data;
  const tex = lensTexture(id).data;
  const lum = (i: number) => (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255;
  // 원래 눈동자의 밝기: 어두운 눈과 밝은 눈 모두 그늘만 가져오게 평균을 기준으로 봄
  let [sum, n, top] = [0, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x + x0 - c.x, y + y0 - c.y) / iris;
      if (d > 0.9 || mask(x + x0, y + y0) < 0.8) continue;
      const v = lum((y * w + x) * 4);
      if (d > 0.4) {
        sum += v;
        n++;
      }
      top = Math.max(top, v);
    }
  if (!n) return;
  const base = Math.max(0.06, sum / n);
  const strength = 0.3 + level * 0.11;
  const right = { x: -up.y, y: up.x };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [dx, dy] = [(x + x0 + 0.5 - c.x) / r, (y + y0 + 0.5 - c.y) / r];
      const m = mask(x + x0, y + y0);
      if (dx * dx + dy * dy >= 1 || m <= 0) continue;
      const u = dx * right.x + dy * right.y;
      const v = -(dx * up.x + dy * up.y);
      const t = (Math.min(SIZE - 1, Math.floor((v * 0.5 + 0.5) * SIZE)) * SIZE + Math.min(SIZE - 1, Math.floor((u * 0.5 + 0.5) * SIZE))) * 4;
      const o = (y * w + x) * 4;
      const l = lum(o);
      const spark = smooth(0.42, 0.72, l) * (1 - smooth(0.6, 0.95, Math.hypot(dx, dy))); // 원래 눈빛
      const a = (tex[t + 3] / 255) * strength * m * (1 - spark);
      if (a <= 0.004) continue;
      // 위는 눈꺼풀 그늘로 어둡고, 빛이 들어오는 반대쪽 아래가 환함
      const lit = Math.min(1.25, Math.max(0.45, 0.72 + (l / base - 1) * 0.32)) * (0.56 + 0.52 * smooth(-0.9, 0.62, v));
      for (let k = 0; k < 3; k++) px[o + k] = mix(px[o + k], tex[t + k] * lit, a);
    }
  g.putImageData(img, x0, y0);
  // 눈빛이 없는 사진이면 창문 빛을 아주 부드럽게
  if (top < 0.5) {
    g.save();
    g.translate(c.x + up.x * r * 0.36 - right.x * r * 0.16, c.y + up.y * r * 0.36 - right.y * r * 0.16);
    g.rotate(Math.atan2(right.y, right.x));
    g.scale(0.62, 1);
    const s = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.24);
    s.addColorStop(0, "rgba(255,255,255,0.85)");
    s.addColorStop(0.45, "rgba(250,250,255,0.6)");
    s.addColorStop(1, "rgba(250,250,255,0)");
    g.fillStyle = s;
    g.fillRect(-r * 0.3, -r * 0.3, r * 0.6, r * 0.6);
    g.restore();
  }
}
