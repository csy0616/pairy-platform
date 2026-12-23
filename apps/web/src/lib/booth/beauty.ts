"use client";

// =============================================================
//  뽀샵 보정 (피부 · 눈 · 얼굴)
//   - 얼굴 위치는 MediaPipe Face Landmarker 가 폰 안에서 찾음. 사진은 서버로 보내지 않음
//   - 버전 고정(0.10.21): 1.x 부터는 사용 통계를 구글로 보내고 동의를 받아야 해서 올리지 않음
//   - 모델을 못 불러오면(오프라인 등) 얼굴이 필요 없는 화사하게 · 뽀샤시만 적용
// =============================================================

import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { CHEEKS, EYES, JAW, LIP_IN, LIP_OUT, NOSE, OVAL, dist, eyeFrame, hair, mid, noiseAt, onCurve, withForehead, type Pt } from "./face-geo";
import { CHEEKS_COLORS, MAKEUP_KEYS, MAKEUP_OFF, paintMakeup, type Makeup } from "./makeup";
import { LENSES } from "./lens";
import { hideMediaPipeInfo } from "./quiet";

type Retouch = { eye: number; skin: number; slim: number; white: number; lash: number; glow: number; blush: number; lip: number; aegyo: number }; // 각 0~5
export type Beauty = Retouch & Makeup;
const RETOUCH_OFF: Retouch = { eye: 0, skin: 0, slim: 0, white: 0, lash: 0, glow: 0, blush: 0, lip: 0, aegyo: 0 };
export const BEAUTY_OFF: Beauty = { ...RETOUCH_OFF, ...MAKEUP_OFF };
export const BEAUTY_PRESETS: { name: string; value: Retouch }[] = [
  { name: "끄기", value: RETOUCH_OFF },
  { name: "내추럴", value: { eye: 1, skin: 2, slim: 1, white: 1, lash: 1, glow: 1, blush: 1, lip: 1, aegyo: 1 } },
  { name: "뽀샤시", value: { eye: 1, skin: 4, slim: 1, white: 3, lash: 1, glow: 4, blush: 2, lip: 1, aegyo: 1 } },
  { name: "복숭아", value: { eye: 2, skin: 3, slim: 1, white: 1, lash: 2, glow: 2, blush: 4, lip: 4, aegyo: 2 } },
  { name: "프리쿠라", value: { eye: 3, skin: 4, slim: 2, white: 3, lash: 3, glow: 3, blush: 2, lip: 3, aegyo: 3 } },
  { name: "인형눈", value: { eye: 5, skin: 4, slim: 3, white: 3, lash: 5, glow: 2, blush: 3, lip: 3, aegyo: 4 } },
];
export const BEAUTY_LABEL: Record<keyof Retouch, string> = { eye: "눈 크게", skin: "피부 결", slim: "갸름하게", white: "환하게", lash: "속눈썹", glow: "뽀샤시", blush: "볼터치", lip: "입술 생기", aegyo: "애굣살" };
export const BEAUTY_GROUPS: { label: string; keys: (keyof Retouch)[] }[] = [
  { label: "피부", keys: ["glow", "skin", "white"] },
  { label: "눈", keys: ["eye", "lash", "aegyo"] },
  { label: "얼굴", keys: ["slim", "blush", "lip"] },
];
/** 색과 눈꼬리 모양은 세기가 아니라서 빼고 봄 */
export const isBeautyOff = (b: Beauty) => [...(Object.keys(RETOUCH_OFF) as (keyof Beauty)[]), ...MAKEUP_KEYS].every((k) => b[k] === 0);
/** b 가 세트 a 와 같은지 */
export const sameBeauty = (a: Partial<Beauty>, b: Beauty) => (Object.keys(a) as (keyof Beauty)[]).every((k) => a[k] === b[k]);

const KEY = "pairy-beauty";
export function loadBeauty(): Beauty {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Beauty> | null;
    if (o) return Object.fromEntries(Object.keys(BEAUTY_OFF).map((k) => [k, Math.min(k === "iris" ? LENSES.length - 1 : k === "cheek" ? CHEEKS_COLORS.length - 1 : 5, Math.max(0, Math.floor(Number(o[k as keyof Beauty])) || 0))])) as Beauty;
  } catch {
    /* 기본값 */
  }
  return { ...BEAUTY_OFF, ...BEAUTY_PRESETS[1].value };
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
      return FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL }, runningMode: "IMAGE", numFaces: 8 });
    })
    .catch(() => {
      setTimeout(() => (loading = null), RETRY_MS);
      return null;
    });
  return loading;
}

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
  // 번지는 만큼 여유를 두고 자름. 딱 맞게 자르면 상자 끝에서 보정이 뚝 끊겨 선이 보임
  const pad = (Math.max(...xs) - Math.min(...xs)) * 0.2;
  const x0 = Math.max(0, Math.floor(Math.min(...xs) - pad));
  const y0 = Math.max(0, Math.floor(Math.min(...ys) - pad));
  const w = Math.min(img.width, Math.ceil(Math.max(...xs) + pad)) - x0;
  const h = Math.min(img.height, Math.ceil(Math.max(...ys) + pad)) - y0;
  if (w < 8 || h < 8) return;
  const crop = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) crop.set(img.data.subarray(((y + y0) * img.width + x0) * 4, ((y + y0) * img.width + x0 + w) * 4), y * w * 4);
  const blur = b.skin ? boxBlur(crop, w, h, Math.max(1, Math.round((w / 1.4) * 0.018))) : null;
  const mask = faceMask(p, x0, y0, w, h, (w / 1.4) * 0.05);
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

/** 속눈썹을 한 올씩. 바깥으로 갈수록 길고 눕고, 두세 올씩 끝이 모임. 고개를 기울이거나 눈을 감아도 눈꺼풀을 따라감 */
function lashes(g: CanvasRenderingContext2D, p: Pt[], level: number) {
  g.save();
  g.lineCap = "round";
  EYES.forEach((e, side) => {
    const { w, lid, low, open, go } = eyeFrame(p, e);
    if (w < 8) return;
    const lift = open * 2 - 1; // 감으면 아래로 내려옴
    const noise = noiseAt(side);

    // 눈매: 속눈썹 뿌리를 따라 바깥이 조금 도톰한 그늘
    for (let i = 0; i < 24; i++) {
      const s = 1 - i / 24;
      const [q, r] = [onCurve(lid, i / 24), onCurve(lid, (i + 1) / 24)];
      g.strokeStyle = `rgba(46,26,26,${(0.16 + level * 0.05) * (0.35 + s * 0.65)})`;
      g.lineWidth = w * (0.012 + s * 0.012 + level * 0.0022);
      g.beginPath();
      g.moveTo(q.x, q.y);
      g.lineTo(r.x, r.y);
      g.stroke();
    }

    const n = 20 + level * 4;
    const long = w * (0.075 + level * 0.021);
    for (let i = 0; i < n; i++) {
      const t = ((i + noise(i) * 0.7) / n) * 0.9; // 눈 앞머리는 비움
      const s = 1 - t;
      const grow = 0.3 + 0.7 * Math.min(1, s / 0.72) ** 1.4;
      const len = long * grow * (0.72 + noise(i + 40) * 0.4) * (s > 0.94 ? 0.82 : 1);
      const lean = -0.18 + 1.12 * s ** 1.5;
      const gather = (((i % 3) - 1) * -0.09 + (noise(i + 80) - 0.5) * 0.1) * len;
      const root = onCurve(lid, t);
      const high = lift >= 0 ? 0.35 + 0.65 * lift : 0.55 * lift;
      const bend = go(root, lean * len * 0.62, high * len * 0.36);
      const tip = go(root, lean * len + gather, high * len * (1.02 - Math.max(0, lean) * 0.26));
      g.fillStyle = `rgba(36,20,22,${0.55 + noise(i + 7) * 0.33})`;
      hair(g, root, bend, tip, w * (0.0062 + level * 0.0009) * (0.75 + noise(i + 21) * 0.5));
    }
    // 아래 속눈썹은 짧고 옅게, 바깥쪽 절반만
    if (level > 1 && open > 0.3)
      for (let i = 0; i < 6 + level; i++) {
        const t = 0.06 + ((i + noise(i + 60) * 0.6) / (6 + level)) * 0.5;
        const root = onCurve(low, t);
        const len = long * (0.3 + noise(i + 11) * 0.16);
        g.fillStyle = `rgba(52,32,32,${0.22 + level * 0.05})`;
        hair(g, root, go(root, len * 0.28, -len * 0.55), go(root, len * (0.62 - t * 0.5), -len), w * 0.005);
      }
  });
  g.restore();
}

/** 볼터치 · 입술 생기 · 애굣살: 색을 얇게 얹음 */
function makeup(g: CanvasRenderingContext2D, p: Pt[], b: Beauty) {
  const face = dist(p[234], p[454]);
  if (face < 24) return;
  const roll = Math.atan2(p[263].y - p[33].y, p[263].x - p[33].x);
  g.save();
  if (b.blush)
    for (const [cheek, edge] of CHEEKS) {
      const c = { x: p[cheek].x + (p[NOSE].x - p[cheek].x) * 0.12, y: p[cheek].y + (p[NOSE].y - p[cheek].y) * 0.12 };
      const near = Math.min(1, dist(c, p[edge]) / (face * 0.16)); // 옆얼굴이면 먼 쪽 볼은 옅게
      const r = face * 0.25;
      g.save();
      g.translate(c.x, c.y);
      g.rotate(roll + (cheek === 50 ? 0.32 : -0.32));
      g.scale(1, 0.62);
      for (const [mode, a] of [["multiply", 0.042], ["soft-light", 0.075]] as const) {
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
        [1, 0.72, 0.3, 0].forEach((k, i) => gr.addColorStop(i / 3, `rgba(255,92,124,${a * b.blush * k * near})`));
        g.globalCompositeOperation = mode;
        g.fillStyle = gr;
        g.fillRect(-r, -r, r * 2, r * 2);
      }
      g.restore();
    }
  if (b.lip) {
    const lips = new Path2D();
    for (const ring of [LIP_OUT, LIP_IN]) {
      ring.forEach((i, n) => lips[n ? "lineTo" : "moveTo"](p[i].x, p[i].y));
      lips.closePath();
    }
    // 가장자리가 번지게: 그림자만 남기고 원래 모양은 화면 밖에 그림
    const far = 9999;
    g.shadowOffsetX = far;
    g.shadowBlur = Math.max(1, face * 0.014);
    g.translate(-far, 0);
    for (const [mode, a] of [["multiply", 0.085], ["soft-light", 0.13]] as const) {
      g.globalCompositeOperation = mode;
      g.shadowColor = `rgba(236,52,92,${a * b.lip})`;
      g.fillStyle = "#000";
      g.fill(lips, "evenodd");
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.shadowColor = "transparent";
  }
  if (b.aegyo)
    for (const e of EYES) {
      const w = dist(p[e.outer], p[e.inner]);
      const down = { x: Math.cos(roll + Math.PI / 2), y: Math.sin(roll + Math.PI / 2) };
      const low = e.low.map((i) => p[i]);
      const line = (off: number, from: number, to: number) => {
        g.beginPath();
        for (let i = 0; i <= 14; i++) {
          const t = from + ((to - from) * i) / 14;
          const q = onCurve(low, t);
          const k = w * off * Math.sin(Math.PI * (0.12 + 0.76 * (i / 14)));
          g[i ? "lineTo" : "moveTo"](q.x + down.x * k, q.y + down.y * k);
        }
      };
      g.lineCap = "round";
      for (const [off, wide, color, a, mode] of [[0.115, 0.13, "255,240,232", 0.017, "screen"], [0.225, 0.1, "150,84,72", 0.0075, "multiply"]] as const) {
        g.globalCompositeOperation = mode;
        g.strokeStyle = `rgba(${color},${a * b.aegyo})`;
        for (let i = 9; i > 0; i--) {
          g.lineWidth = (w * wide * i) / 6;
          line(off, 0.1 + (9 - i) * 0.012, 0.9 - (9 - i) * 0.012);
          g.stroke();
        }
      }
    }
  g.restore();
}

/** 뽀샤시: 흐린 사진을 밝게 겹쳐서 밝은 곳이 번져 보이게. 또렷함은 그대로 둠 */
function bloom(g: CanvasRenderingContext2D, canvas: HTMLCanvasElement, level: number) {
  const s = document.createElement("canvas");
  s.width = Math.max(8, Math.round(canvas.width / 5));
  s.height = Math.max(8, Math.round(canvas.height / 5));
  const q = s.getContext("2d", { willReadFrequently: true });
  if (!q) return;
  q.drawImage(canvas, 0, 0, s.width, s.height);
  const img = q.getImageData(0, 0, s.width, s.height);
  const soft = boxBlur(img.data, s.width, s.height, Math.max(1, Math.round(Math.min(s.width, s.height) * 0.022)));
  for (let i = 0; i < img.data.length; i += 4)
    for (let c = 0; c < 3; c++) {
      const v = soft[i + c] / 255;
      img.data[i + c] = 255 * v ** 1.35; // 어두운 곳까지 뿌옇게 뜨지 않게
    }
  q.putImageData(img, 0, 0);
  g.save();
  g.imageSmoothingQuality = "high";
  g.globalCompositeOperation = "screen";
  g.globalAlpha = 0.09 * level;
  g.drawImage(s, 0, 0, canvas.width, canvas.height);
  g.globalCompositeOperation = "soft-light";
  g.globalAlpha = 0.05 * level;
  g.fillStyle = "#FFE9EF";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.restore();
}

/** canvas 를 그 자리에서 보정. 찾은 얼굴 수를 돌려줌 (모델이 없으면 -1) */
export async function applyBeauty(canvas: HTMLCanvasElement, b: Beauty): Promise<number> {
  if (isBeautyOff(b)) return 0;
  const lm = await prepareFaces();
  const faces = lm ? lm.detect(canvas).faceLandmarks.map((f) => f.map((q) => ({ x: q.x * canvas.width, y: q.y * canvas.height }))) : [];
  return retouch(canvas, faces, b) && lm ? faces.length : -1;
}

/** 얼굴 점을 아는 사진 보정 */
export function retouch(canvas: HTMLCanvasElement, faces: Pt[][], b: Beauty) {
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) return false;
  const img = g.getImageData(0, 0, canvas.width, canvas.height);
  faces = faces.map((p) => withForehead(img, p));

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
  if (b.glow) bloom(g, canvas, b.glow);
  const made = MAKEUP_KEYS.some((k) => b[k]);
  if (made || b.lash || b.blush || b.lip || b.aegyo)
    for (const p of faces) {
      // 눈을 키운 만큼 속눈썹 위치도 같이 옮김
      const k = 1 + b.eye * 0.05 * 0.62;
      const q = p.slice();
      for (const e of EYES) {
        const c = mid(p[e.outer], p[e.inner]);
        for (const i of [...e.lid, ...e.low.slice(1, -1), ...e.iris]) if (p[i]) q[i] = { x: c.x + (p[i].x - c.x) * k, y: c.y + (p[i].y - c.y) * k };
      }
      if (made) paintMakeup(g, q, b);
      makeup(g, q, b);
      if (b.lash && !b.spike) lashes(g, q, b.lash);
    }
  return true;
}
