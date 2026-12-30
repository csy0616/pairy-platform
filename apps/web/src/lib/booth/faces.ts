"use client";

// 얼굴 자리 찾기: 고양이 귀 같은 낙서를 머리에 맞춰 붙이고, 스티커가 얼굴을 가리지 않게

import { loadImage, makeCanvas } from "@/lib/image";
import { prepareFaces } from "./beauty";

/** 전부 사진 크기의 0~1. top = 머리 꼭대기(어림), w = 얼굴 폭 ÷ 사진 폭, roll = 고개 기울기(°) */
export type Face = { x: number; y: number; topX: number; topY: number; w: number; roll: number };
export type CutFaces = { aspect: number; faces: Face[] };

const cache = new WeakMap<Blob, Promise<CutFaces>>();

export function findFaces(cut: Blob): Promise<CutFaces> {
  if (!cache.has(cut)) {
    const p = (async () => {
      const url = URL.createObjectURL(cut);
      try {
        const img = await loadImage(url);
        const [c, g] = makeCanvas(img.naturalWidth, img.naturalHeight);
        g.drawImage(img, 0, 0);
        const lm = await prepareFaces();
        const found = lm ? lm.detect(c).faceLandmarks : [];
        const faces = found.map((f): Face => {
          const px = (i: number) => ({ x: f[i].x * c.width, y: f[i].y * c.height });
          const [brow, chin, l, r] = [px(10), px(152), px(234), px(454)];
          const up = { x: brow.x - chin.x, y: brow.y - chin.y };
          // 10번 점은 이마 끝이라, 머리카락 높이만큼 더 올림
          const top = { x: brow.x + up.x * 0.24, y: brow.y + up.y * 0.24 };
          return {
            x: (brow.x + chin.x) / 2 / c.width,
            y: (brow.y + chin.y) / 2 / c.height,
            topX: top.x / c.width,
            topY: top.y / c.height,
            w: Math.hypot(r.x - l.x, r.y - l.y) / c.width,
            roll: (Math.atan2(r.y - l.y, r.x - l.x) * 180) / Math.PI,
          };
        });
        return { aspect: c.width / c.height, faces };
      } finally {
        URL.revokeObjectURL(url);
      }
    })();
    cache.set(cut, p);
    p.catch(() => cache.delete(cut));
  }
  return cache.get(cut)!;
}

/** 사진을 좌우로 뒤집었을 때의 자리 */
export const mirrorFaces = ({ aspect, faces }: CutFaces): CutFaces => ({ aspect, faces: faces.map((f) => ({ ...f, x: 1 - f.x, topX: 1 - f.topX, roll: -f.roll })) });

/** 사진을 칸에 꽉 채워 자른 뒤의 자리 (칸 크기의 0~1) */
export function facesInCell({ aspect, faces }: CutFaces, cellAspect: number): Face[] {
  const kx = Math.max(1, aspect / cellAspect);
  const ky = Math.max(1, cellAspect / aspect);
  const fx = (v: number) => (v - 0.5) * kx + 0.5;
  const fy = (v: number) => (v - 0.5) * ky + 0.5;
  return faces.map((f) => ({ x: fx(f.x), y: fy(f.y), topX: fx(f.topX), topY: fy(f.topY), w: f.w * kx, roll: f.roll }));
}
