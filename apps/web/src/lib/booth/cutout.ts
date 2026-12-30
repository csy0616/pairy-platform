"use client";

// 사람 오려 내기 (증명사진 · 프리쿠라 배경이 같이 씀). 전부 폰 안에서 처리
//   1) 머리카락 · 얼굴 · 몸 · 옷을 따로 알아보는 모델 (16MB). 아직 못 받았으면 작은 모델로
//   2) 사진의 실제 윤곽선에 마스크를 맞춤 (guided filter): 머리카락 · 어깨 선이 또렷해짐
//   3) 구멍 메우기 · 잡티 지우기, 증명사진은 어깨 아래 몸이 잘리지 않게 채움

import type { ImageSegmenter } from "@mediapipe/tasks-vision";
import { makeCanvas } from "@/lib/image";
import { cleanMask, fillBody, guidedFilter } from "./mask";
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

const WORK = 512; // 마스크를 다듬는 크기 (긴 변)

/** 사람만 남긴 투명 배경 그림. 사람이 안 보이면 null. body = 증명사진처럼 어깨 아래가 사진 끝까지 이어질 때 */
export async function cutOutPerson(photo: HTMLCanvasElement, { body = false } = {}) {
  const result = (await segmenter()).segment(photo);
  const k = Math.min(1, WORK / Math.max(photo.width, photo.height));
  const [small, sg] = makeCanvas(photo.width * k, photo.height * k);
  const { width: w, height: h } = small;
  let p: Float32Array;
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
    sg.imageSmoothingQuality = "high";
    sg.drawImage(mc, 0, 0, w, h);
    const d = sg.getImageData(0, 0, w, h).data;
    p = Float32Array.from({ length: w * h }, (_, i) => d[i * 4] / 255);
  } finally {
    result.close();
  }

  sg.drawImage(photo, 0, 0, w, h);
  const px = sg.getImageData(0, 0, w, h).data;
  const gray = Float32Array.from({ length: w * h }, (_, i) => (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255);
  if (body) fillBody(p, w, h);
  const { alpha, area } = cleanMask(guidedFilter(gray, p, w, h, Math.round(w / 60), 0.0008), p, w, h);
  if (area < 0.05) return null;

  const out = sg.createImageData(w, h);
  for (let i = 0; i < alpha.length; i++) out.data[i * 4 + 3] = alpha[i] * 255;
  sg.putImageData(out, 0, 0);
  const [c, g] = makeCanvas(photo.width, photo.height);
  g.imageSmoothingQuality = "high";
  g.drawImage(small, 0, 0, c.width, c.height);
  g.globalCompositeOperation = "source-in";
  g.drawImage(photo, 0, 0);
  return c;
}
