"use client";

// 사람 오려 내기 (증명사진 · 프리쿠라 배경이 같이 씀). 전부 폰 안에서 처리
//   1) 머리카락 · 얼굴 · 몸 · 옷을 따로 알아보는 모델 (16MB). 아직 못 받았으면 작은 모델로
//      한 번에 256칸으로만 봐서, 사람이 있는 곳을 칸칸이 나눠 가까이서 다시 봄 (뻗은 팔 · 손)
//   2) 사진의 실제 윤곽선에 마스크를 맞춤 (guided filter, 색까지): 머리카락 · 어깨 선이 또렷해짐
//   3) 구멍 메우기 · 잡티 지우기 · 가장자리에 묻은 배경색 걷어 내기, 증명사진은 어깨 아래 몸이 잘리지 않게 채움

import type { ImageSegmenter } from "@mediapipe/tasks-vision";
import { makeCanvas } from "@/lib/image";
import { cleanEdge, cleanMask, fillBody, guidedFilter, lookBoxes, personBox, type Box } from "./mask";
import { hideMediaPipeInfo } from "./quiet";

// 얼굴 보정(beauty.ts)과 같은 이유로 0.10.21 고정
const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const BASE = "https://storage.googleapis.com/mediapipe-models/image_segmenter";
const MODELS = {
  fine: `${BASE}/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite`,
  small: `${BASE}/selfie_segmenter/float16/latest/selfie_segmenter.tflite`,
};
const WAIT_MS = 15_000; // 큰 모델을 이만큼 기다려 보고 안 오면 작은 모델로 (받기는 계속함)

const loading: Partial<Record<keyof typeof MODELS, Promise<ImageSegmenter>>> = {};
function load(kind: keyof typeof MODELS) {
  hideMediaPipeInfo();
  return (loading[kind] ??= import("@mediapipe/tasks-vision")
    .then(async ({ FilesetResolver, ImageSegmenter }) =>
      ImageSegmenter.createFromOptions(await FilesetResolver.forVisionTasks(WASM), {
        baseOptions: { modelAssetPath: MODELS[kind] },
        runningMode: "IMAGE",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      }),
    )
    .catch((e) => {
      delete loading[kind];
      throw e;
    }));
}
/** 화면에 들어왔을 때 미리 받아 두기 */
export const prepareSegmenter = () => load("fine");

async function segmenter() {
  const late = new Promise<never>((_, no) => setTimeout(() => no(new Error("late")), WAIT_MS));
  return Promise.race([load("fine"), late]).catch(() => load("small"));
}

const WORK = 960; // 마스크를 다듬는 크기 (긴 변)

/** 사진의 한 부분을 모델에 보여 주고 사람일 확률(0~1)을 받음 */
function look(model: ImageSegmenter, photo: HTMLCanvasElement, b: Box) {
  const [c, g] = makeCanvas(256, 256);
  g.imageSmoothingQuality = "high";
  g.drawImage(photo, b.x, b.y, b.w, b.h, 0, 0, 256, 256);
  const result = model.segment(c);
  try {
    const masks = result.confidenceMasks ?? [];
    if (!masks.length) throw new Error("mask");
    // 여러 칸짜리 모델은 0번이 배경 -> 1 에서 뺌. 한두 칸짜리는 마지막이 사람
    const multi = masks.length > 2;
    const m = multi ? masks[0] : masks[masks.length - 1];
    const v = m.getAsFloat32Array();
    const [mc, mg] = makeCanvas(m.width, m.height);
    const img = mg.createImageData(m.width, m.height);
    for (let i = 0; i < v.length; i++) {
      img.data[i * 4] = (multi ? 1 - v[i] : v[i]) * 255;
      img.data[i * 4 + 3] = 255;
    }
    mg.putImageData(img, 0, 0);
    return mc;
  } finally {
    result.close();
  }
}
/** 확률 그림을 w × h 로 늘림 */
function stretch(m: HTMLCanvasElement, w: number, h: number) {
  const [, g] = makeCanvas(w, h);
  g.imageSmoothingQuality = "high";
  g.drawImage(m, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  return Float32Array.from({ length: w * h }, (_, i) => d[i * 4] / 255);
}

/** 전체를 한 번 보고, 사람이 있는 곳은 가까이서 여러 번 다시 봄 */
function findPerson(model: ImageSegmenter, photo: HTMLCanvasElement, w: number, h: number) {
  const whole = stretch(look(model, photo, { x: 0, y: 0, w: photo.width, h: photo.height }), w, h);
  const at = personBox(whole, w, h);
  if (!at) return whole;
  const sum = whole.map((v) => v * 0.35);
  const weight = new Float32Array(w * h).fill(0.35);
  const s = photo.width / w;
  for (const b of lookBoxes(at, w, h)) {
    const [x0, y0, bw, bh] = [Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)];
    const p = stretch(look(model, photo, { x: x0 * s, y: y0 * s, w: bw * s, h: bh * s }), bw, bh);
    // 칸의 가장자리는 덜 믿음. 사진 끝과 맞닿은 쪽은 그대로
    const fade = (i: number, n: number, open0: boolean, open1: boolean) => {
      const e = n * 0.22;
      return Math.max(0.02, Math.min(1, open0 ? 1 : (i + 1) / e, open1 ? 1 : (n - i) / e));
    };
    for (let y = 0; y < bh; y++) {
      const wy = fade(y, bh, y0 <= 0, y0 + bh >= h);
      for (let x = 0; x < bw; x++) {
        const o = (y0 + y) * w + x0 + x;
        if (y0 + y >= h || x0 + x >= w) continue;
        const v = p[y * bw + x];
        // 확실하다고 할수록 크게 침 (가까이서는 확실한데 멀리서는 애매한 손끝이 살아남음)
        const k = wy * fade(x, bw, x0 <= 0, x0 + bw >= w) * (0.25 + Math.abs(v - 0.5) * (v > 0.5 ? 2 : 1.4));
        sum[o] += v * k;
        weight[o] += k;
      }
    }
  }
  return sum.map((v, i) => v / weight[i]);
}

/** 사람만 남긴 투명 배경 그림. 사람이 안 보이면 null. body = 증명사진처럼 어깨 아래가 사진 끝까지 이어질 때 */
export async function cutOutPerson(photo: HTMLCanvasElement, { body = false } = {}) {
  const model = await segmenter();
  const k = Math.min(1, WORK / Math.max(photo.width, photo.height));
  const [small, sg] = makeCanvas(photo.width * k, photo.height * k);
  const { width: w, height: h } = small;
  const p = findPerson(model, photo, w, h);
  await new Promise((r) => setTimeout(r)); // 화면이 멈춰 보이지 않게 한 번 쉼

  sg.imageSmoothingQuality = "high";
  sg.drawImage(photo, 0, 0, w, h);
  const px = sg.getImageData(0, 0, w, h).data;
  const rgb = Float32Array.from({ length: w * h * 3 }, (_, i) => px[((i / 3) | 0) * 4 + (i % 3)] / 255);
  if (body) fillBody(p, w, h);
  // 넓게 한 번(윤곽 찾기), 좁게 한 번(머리카락)
  const near = guidedFilter(rgb, p, w, h, Math.round(w / 48), 0.0012);
  const fine = guidedFilter(rgb, near, w, h, Math.max(2, Math.round(w / 160)), 0.0004);
  const { alpha, area } = cleanMask(fine, p, w, h);
  if (area < 0.04) return null;
  cleanEdge(rgb, alpha, w, h, Math.round(w / 90));

  const out = sg.createImageData(w, h);
  const [edge, eg] = makeCanvas(w, h); // 배경색을 걷어 낸 가장자리
  const tint = eg.createImageData(w, h);
  for (let i = 0; i < alpha.length; i++) {
    out.data[i * 4 + 3] = alpha[i] * 255;
    if (alpha[i] <= 0 || alpha[i] > 0.94) continue;
    for (let c = 0; c < 3; c++) tint.data[i * 4 + c] = rgb[i * 3 + c] * 255;
    tint.data[i * 4 + 3] = Math.min(1, (1 - alpha[i]) * 3) * 255;
  }
  sg.putImageData(out, 0, 0);
  eg.putImageData(tint, 0, 0);
  const [c, g] = makeCanvas(photo.width, photo.height);
  g.imageSmoothingQuality = "high";
  g.drawImage(small, 0, 0, c.width, c.height);
  g.globalCompositeOperation = "source-in";
  g.drawImage(photo, 0, 0);
  g.globalCompositeOperation = "source-atop";
  g.drawImage(edge, 0, 0, c.width, c.height);
  return c;
}
