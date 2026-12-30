"use client";

// =============================================================
//  뽀샵 보정 (눈 크게 · 피부 매끈 · 갸름하게 · 화사하게 · 속눈썹)
//   - 얼굴 위치는 MediaPipe Face Landmarker 가 폰 안에서 찾음. 사진은 서버로 보내지 않음
//   - 버전 고정(0.10.21): 1.x 부터는 사용 통계를 구글로 보내고 동의를 받아야 해서 올리지 않음
//   - 모델을 못 불러오면(오프라인 등) 얼굴이 필요 없는 "화사하게"만 적용
// =============================================================

import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { hideMediaPipeInfo } from "./quiet";

export type Beauty = { eye: number; skin: number; slim: number; white: number; lash: number }; // 각 0~5
export const BEAUTY_OFF: Beauty = { eye: 0, skin: 0, slim: 0, white: 0, lash: 0 };
export const BEAUTY_PRESETS: { name: string; value: Beauty }[] = [
  { name: "자연스럽게", value: { eye: 1, skin: 2, slim: 1, white: 1, lash: 0 } },
  { name: "프리쿠라", value: { eye: 3, skin: 3, slim: 2, white: 2, lash: 2 } },
  { name: "인형눈", value: { eye: 5, skin: 4, slim: 3, white: 3, lash: 4 } },
  { name: "끄기", value: BEAUTY_OFF },
];
export const BEAUTY_LABEL: Record<keyof Beauty, string> = { eye: "눈 크게", skin: "피부 매끈", slim: "갸름하게", white: "화사하게", lash: "속눈썹" };
export const isBeautyOff = (b: Beauty) => Object.values(b).every((v) => v === 0);
export const sameBeauty = (a: Beauty, b: Beauty) => (Object.keys(a) as (keyof Beauty)[]).every((k) => a[k] === b[k]);

const KEY = "pairy-beauty";
export function loadBeauty(): Beauty {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Beauty> | null;
    if (o) return Object.fromEntries(Object.keys(BEAUTY_OFF).map((k) => [k, Math.min(5, Math.max(0, Number(o[k as keyof Beauty]) || 0))])) as Beauty;
  } catch {
    /* 기본값 */
  }
  return BEAUTY_PRESETS[0].value;
}
export function saveBeauty(b: Beauty) {
  try {
    localStorage.setItem(KEY, JSON.stringify(b));
  } catch {
    /* 무시 */
  }
}

// ---------- 얼굴 찾기 ----------
const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let loading: Promise<FaceLandmarker | null> | null = null;
const RETRY_MS = 20_000; // 실패하면 잠시 쉬었다가 다시 (미리보기가 매 순간 다시 받으려 하지 않게)
/** 처음 한 번만 내려받음 (약 13MB, 이후 브라우저 캐시). 실패하면 null */
export function prepareFaces() {
  hideMediaPipeInfo();
  loading ??= import("@mediapipe/tasks-vision")
    .then(async ({ FaceLandmarker, FilesetResolver }) => {
      const files = await FilesetResolver.forVisionTasks(WASM);
      return FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL }, runningMode: "IMAGE", numFaces: 6 });
    })
    .catch(() => {
      setTimeout(() => (loading = null), RETRY_MS);
      return null;
    });
  return loading;
}

type Pt = { x: number; y: number };
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// MediaPipe 얼굴 점 번호
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const EYES = [
  { outer: 33, inner: 133, lid: [33, 246, 161, 160, 159, 158, 157, 173, 133] },
  { outer: 263, inner: 362, lid: [263, 466, 388, 387, 386, 385, 384, 398, 362] },
];
const JAW = [
  [172, 136, 150],
  [397, 365, 379],
];
const NOSE = 1;

// ---------- 픽셀 처리 ----------
/** 원 안쪽 픽셀을 map(픽셀 위치) 에서 가져와 다시 그림 (양선형 보간) */
function warpCircle(img: ImageData, c: Pt, r: number, map: (x: number, y: number, d: number) => Pt) {
  const { width: W, height: H, data } = img;
  const x0 = Math.max(0, Math.floor(c.x - r));
  const y0 = Math.max(0, Math.floor(c.y - r));
  const x1 = Math.min(W - 1, Math.ceil(c.x + r));
  const y1 = Math.min(H - 1, Math.ceil(c.y + r));
  if (x1 <= x0 || y1 <= y0) return;
  const src = data.slice(y0 * W * 4, (y1 + 1) * W * 4); // 읽는 값이 바뀐 값과 섞이지 않게 복사
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const d = Math.hypot(x - c.x, y - c.y);
      if (d >= r) continue;
      const s = map(x, y, d);
      const sx = Math.min(W - 1.001, Math.max(0, s.x));
      const sy = Math.min(y1 - 0.001, Math.max(y0, s.y)) - y0;
      const ix = Math.floor(sx);
      const iy = Math.floor(sy);
      const fx = sx - ix;
      const fy = sy - iy;
      const a = (iy * W + ix) * 4;
      const b = iy + 1 <= y1 - y0 ? a + W * 4 : a;
      const o = (y * W + x) * 4;
      for (let k = 0; k < 3; k++)
        data[o + k] = (src[a + k] * (1 - fx) + src[a + 4 + k] * fx) * (1 - fy) + (src[b + k] * (1 - fx) + src[b + 4 + k] * fx) * fy;
    }
}

/** 상자 흐림 두 번 (가로 · 세로). Safari 는 canvas filter 를 못 써서 직접 계산 */
function boxBlur(src: Uint8ClampedArray, w: number, h: number, r: number) {
  let from = new Float32Array(src);
  let to = new Float32Array(src.length);
  const pass = (n: number, m: number, step: number, line: number) => {
    const div = 1 / (r * 2 + 1);
    for (let j = 0; j < m; j++)
      for (let k = 0; k < 3; k++) {
        const base = j * line + k;
        let sum = 0;
        for (let i = -r; i <= r; i++) sum += from[base + Math.min(n - 1, Math.max(0, i)) * step];
        for (let i = 0; i < n; i++) {
          to[base + i * step] = sum * div;
          sum += from[base + Math.min(n - 1, i + r + 1) * step] - from[base + Math.max(0, i - r) * step];
        }
      }
    [from, to] = [to, from];
  };
  for (let n = 0; n < 2; n++) {
    pass(w, h, 4, w * 4);
    pass(h, w, w * 4, 4);
  }
  return from;
}

/** 얼굴 모양 마스크 (가장자리는 부드럽게). 눈 · 눈썹 · 입은 빼서 또렷하게 남김 */
function faceMask(p: Pt[], x0: number, y0: number, w: number, h: number, soft: number) {
  const s = Math.min(1, 160 / w); // 작게 그려서 늘리면 가장자리가 저절로 부드러워짐
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * s));
  c.height = Math.max(1, Math.round(h * s));
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const poly = (idx: number[]) => {
    g.beginPath();
    idx.forEach((i, n) => g[n ? "lineTo" : "moveTo"]((p[i].x - x0) * s, (p[i].y - y0) * s));
    g.closePath();
    g.fill();
  };
  g.fillStyle = "#fff";
  poly(OVAL);
  g.globalCompositeOperation = "destination-out";
  for (const e of EYES) {
    const m = mid(p[e.outer], p[e.inner]);
    const r = dist(p[e.outer], p[e.inner]);
    g.beginPath();
    g.ellipse((m.x - x0) * s, (m.y - y0 - r * 0.15) * s, r * 0.72 * s, r * 0.62 * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  const lip = mid(p[61], p[291]);
  g.beginPath();
  g.ellipse((lip.x - x0) * s, (lip.y - y0) * s, dist(p[61], p[291]) * 0.58 * s, Math.max(dist(p[0], p[17]) * 0.62, 2) * s, 0, 0, Math.PI * 2);
  g.fill();
  const small = g.getImageData(0, 0, c.width, c.height).data;
  const rgb = new Uint8ClampedArray(small.length);
  for (let i = 0; i < small.length; i += 4) rgb[i] = small[i + 3];
  const blurred = boxBlur(rgb, c.width, c.height, Math.max(1, Math.round(soft * s)));
  return (x: number, y: number) => {
    const ix = Math.min(c.width - 1, Math.round(x * s));
    const iy = Math.min(c.height - 1, Math.round(y * s));
    return blurred[(iy * c.width + ix) * 4] / 255;
  };
}

const brighten = (v: number, k: number) => v + (255 - v) * k * (v / 255); // 어두운 곳은 덜, 밝은 피부는 더

function smoothAndBrighten(img: ImageData, p: Pt[], b: Beauty) {
  const xs = OVAL.map((i) => p[i].x);
  const ys = OVAL.map((i) => p[i].y);
  const x0 = Math.max(0, Math.floor(Math.min(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const w = Math.min(img.width, Math.ceil(Math.max(...xs))) - x0;
  const h = Math.min(img.height, Math.ceil(Math.max(...ys))) - y0;
  if (w < 8 || h < 8) return;
  const crop = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) crop.set(img.data.subarray(((y + y0) * img.width + x0) * 4, ((y + y0) * img.width + x0 + w) * 4), y * w * 4);
  const blur = b.skin ? boxBlur(crop, w, h, Math.max(1, Math.round(w * 0.018))) : null;
  const mask = faceMask(p, x0, y0, w, h, w * 0.05);
  const amount = b.skin * 0.17;
  const light = b.white * 0.05;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const m = mask(x, y);
      if (m <= 0.01) continue;
      const i = (y * w + x) * 4;
      const o = ((y + y0) * img.width + x + x0) * 4;
      // 차이가 큰 곳(윤곽 · 머리카락)은 흐리지 않아서 얼굴선이 뭉개지지 않음
      const diff = blur ? Math.abs(crop[i] - blur[i]) + Math.abs(crop[i + 1] - blur[i + 1]) + Math.abs(crop[i + 2] - blur[i + 2]) : 0;
      const k = blur ? m * amount * Math.max(0, 1 - diff / 90) : 0;
      for (let c = 0; c < 3; c++) {
        const v = blur ? crop[i + c] + (blur[i + c] - crop[i + c]) * k : crop[i + c];
        img.data[o + c] = brighten(v, light * m);
      }
    }
}

function lashes(g: CanvasRenderingContext2D, p: Pt[], level: number) {
  g.save();
  g.strokeStyle = "rgba(30,18,22,0.85)";
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const e of EYES) {
    const w = dist(p[e.outer], p[e.inner]);
    if (w < 6) continue;
    const center = mid(p[e.outer], p[e.inner]);
    const lid = e.lid.map((i) => p[i]);
    g.lineWidth = w * (0.012 + level * 0.006);
    g.beginPath();
    lid.forEach((q, i) => g[i ? "lineTo" : "moveTo"](q.x, q.y));
    g.stroke();
    // 바깥쪽 여섯 점에서 바깥 · 위로
    for (let i = 0; i < 6; i++) {
      const q = lid[i];
      const out = (q.x - center.x) / w;
      const len = w * (0.05 + level * 0.022) * (1 - i * 0.09);
      const dx = out * 1.3;
      const n = Math.hypot(dx, 1);
      g.lineWidth = w * (0.01 + level * 0.003);
      g.beginPath();
      g.moveTo(q.x, q.y);
      g.quadraticCurveTo(q.x + (dx / n) * len * 0.7, q.y - (len / n) * 0.4, q.x + (dx / n) * len, q.y - len / n);
      g.stroke();
    }
  }
  g.restore();
}

/** canvas 를 그 자리에서 보정. 찾은 얼굴 수를 돌려줌 (모델이 없으면 -1) */
export async function applyBeauty(canvas: HTMLCanvasElement, b: Beauty): Promise<number> {
  if (isBeautyOff(b)) return 0;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) return -1;
  const lm = await prepareFaces();
  const faces = lm ? lm.detect(canvas).faceLandmarks.map((f) => f.map((q) => ({ x: q.x * canvas.width, y: q.y * canvas.height }))) : [];
  const img = g.getImageData(0, 0, canvas.width, canvas.height);

  if (b.white) {
    const k = b.white * 0.018; // 화면 전체는 살짝만, 얼굴은 아래에서 더
    for (let i = 0; i < img.data.length; i += 4) for (let c = 0; c < 3; c++) img.data[i + c] = brighten(img.data[i + c], k);
  }
  for (const p of faces) {
    if (b.skin || b.white) smoothAndBrighten(img, p, b);
    const faceW = dist(p[234], p[454]);
    if (b.slim)
      for (const side of JAW)
        for (const i of side) {
          const c = p[i];
          const to = p[NOSE];
          const d = dist(c, to) || 1;
          const pull = faceW * 0.0075 * b.slim;
          const m = { x: ((to.x - c.x) / d) * pull, y: ((to.y - c.y) / d) * pull * 0.5 };
          const r = faceW * 0.3;
          warpCircle(img, c, r, (x, y, dd) => {
            const k = (1 - (dd / r) ** 2) ** 2;
            return { x: x - m.x * k, y: y - m.y * k };
          });
        }
    if (b.eye)
      for (const e of EYES) {
        const c = mid(p[e.outer], p[e.inner]);
        const r = dist(p[e.outer], p[e.inner]) * 1.15;
        const k = b.eye * 0.05;
        warpCircle(img, c, r, (x, y, d) => {
          const f = 1 - k * (1 - (d / r) ** 2) ** 2;
          return { x: c.x + (x - c.x) * f, y: c.y + (y - c.y) * f };
        });
      }
  }
  g.putImageData(img, 0, 0);
  if (b.lash)
    for (const p of faces) {
      // 눈을 키운 만큼 속눈썹 위치도 같이 옮김
      const k = 1 + b.eye * 0.05 * 0.62;
      const q = p.slice();
      for (const e of EYES) {
        const c = mid(p[e.outer], p[e.inner]);
        for (const i of e.lid) q[i] = { x: c.x + (p[i].x - c.x) * k, y: c.y + (p[i].y - c.y) * k };
      }
      lashes(g, q, b.lash);
    }
  return lm ? faces.length : -1;
}
