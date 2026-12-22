"use client";

// 증명사진: 배경색 바꾸기 + 인화지 8장 배치

import type { ImageSegmenter } from "@mediapipe/tasks-vision";
import { makeCanvas } from "@/lib/image";
import { idSheet, type IdSize } from "./id-layout";

export const ID_BACKDROPS = {
  sky: { label: "하늘", color: "#A9D3F5" },
  blossom: { label: "벚꽃", color: "#FBD3E0" },
  mint: { label: "민트", color: "#BDEBDD" },
  lavender: { label: "라벤더", color: "#D7CBF3" },
  white: { label: "흰색", color: "#FFFFFF" },
} as const;
export type BackdropId = keyof typeof ID_BACKDROPS;

// 얼굴 보정(beauty.ts)과 같은 이유로 0.10.21 고정
const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";

let loading: Promise<ImageSegmenter> | null = null;
export function prepareSegmenter() {
  loading ??= import("@mediapipe/tasks-vision")
    .then(async ({ FilesetResolver, ImageSegmenter }) =>
      ImageSegmenter.createFromOptions(await FilesetResolver.forVisionTasks(WASM), {
        baseOptions: { modelAssetPath: MODEL },
        runningMode: "IMAGE",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      }),
    )
    .catch((e) => {
      loading = null;
      throw e;
    });
  return loading;
}

const smooth = (v: number) => {
  const t = Math.min(1, Math.max(0, (v - 0.25) / 0.5)); // 애매한 가장자리만 부드럽게
  return t * t * (3 - 2 * t);
};

/** 사람만 남긴 투명 배경 그림. 배경색을 바꿀 때마다 다시 계산하지 않게 한 번만 만듦 */
export async function cutOutPerson(photo: HTMLCanvasElement) {
  const seg = await prepareSegmenter();
  const result = seg.segment(photo);
  try {
    const masks = result.confidenceMasks ?? [];
    const mask = masks[masks.length - 1]; // 이 모델은 마지막 칸이 사람
    if (!mask) throw new Error("mask");
    const v = mask.getAsFloat32Array();
    const [m, mg] = makeCanvas(mask.width, mask.height);
    const img = mg.createImageData(mask.width, mask.height);
    let person = 0;
    for (let i = 0; i < v.length; i++) {
      const a = smooth(v[i]);
      person += a;
      img.data[i * 4 + 3] = a * 255;
    }
    if (person / v.length < 0.05) return null; // 사람이 안 보임
    mg.putImageData(img, 0, 0);
    const [c, g] = makeCanvas(photo.width, photo.height);
    g.imageSmoothingQuality = "high";
    g.drawImage(m, 0, 0, c.width, c.height);
    g.globalCompositeOperation = "source-in";
    g.drawImage(photo, 0, 0);
    return c;
  } finally {
    result.close();
  }
}

export function withBackdrop(person: HTMLCanvasElement, backdrop: BackdropId) {
  const [c, g] = makeCanvas(person.width, person.height);
  g.fillStyle = ID_BACKDROPS[backdrop].color;
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(person, 0, 0);
  return c;
}

/** 모눈 인화지(10×15cm, 300dpi)에 8장 + 자르는 선 + 도장 */
export async function printSheet(photo: HTMLCanvasElement, size: IdSize, date: string) {
  const l = idSheet(size);
  const [c, g] = makeCanvas(l.width, l.height);
  g.fillStyle = "#F8FBFF";
  g.fillRect(0, 0, c.width, c.height);
  const grid = (step: number, color: string, w: number) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    for (let x = step; x < c.width; x += step) g.rect(x, -5, 0, c.height + 10);
    for (let y = step; y < c.height; y += step) g.rect(-5, y, c.width + 10, 0);
    g.stroke();
  };
  grid(l.mm, "#DCE8F7", 1);
  grid(l.mm * 5, "#B9D0EC", 1.5);
  g.setLineDash([10, 8]);
  g.strokeStyle = "#7C8294";
  g.lineWidth = 1.5;
  for (const r of l.cells) {
    g.drawImage(photo, r.x, r.y, r.w, r.h);
    g.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
  }
  g.setLineDash([]);
  await document.fonts.ready;
  g.textAlign = "right";
  g.textBaseline = "alphabetic";
  g.fillStyle = "#3777CC";
  g.font = `800 30px "Pretendard Variable", Pretendard, sans-serif`;
  g.fillText("pairy PHOTO STUDIO", c.width - 28, c.height - 46);
  g.font = `600 22px "Pretendard Variable", Pretendard, sans-serif`;
  g.fillText(`${date} · 8장 · ₩0`, c.width - 28, c.height - 18);
  return c;
}
