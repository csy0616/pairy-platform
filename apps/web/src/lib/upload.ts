"use client";

import { api } from "@/lib/api";
import { canvasBlob, drawCover, makeCanvas } from "@/lib/image";

/** 고른 사진을 올리고 id 를 받음. square 면 가운데를 정사각형으로 (프로필 사진) */
export async function uploadPhoto(src: HTMLCanvasElement, square = false) {
  const max = square ? 640 : 1600;
  const k = Math.min(1, max / Math.max(src.width, src.height));
  const side = Math.min(max, src.width, src.height);
  const [c, g] = square ? makeCanvas(side, side) : makeCanvas(src.width * k, src.height * k);
  drawCover(g, src, 0, 0, c.width, c.height);
  return api.savePhoto({ blob: await canvasBlob(c, "image/jpeg", 0.88), kind: "upload", width: c.width, height: c.height });
}
