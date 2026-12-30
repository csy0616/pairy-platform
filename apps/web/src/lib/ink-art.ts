// 도장 자국을 진짜로 찍은 것처럼: 잉크가 덜 묻은 점, 가장자리에 몰린 잉크, 한쪽이 옅게

import { loadImage, makeCanvas } from "./image";

/** 부드러운 얼룩 (0~1). 작은 난수판을 늘려서 겹침 */
function blotch(w: number, h: number, cell: number, seed: number) {
  let a = seed;
  const rnd = () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
  const [s, g] = makeCanvas(Math.max(2, Math.ceil(w / cell)), Math.max(2, Math.ceil(h / cell)));
  const img = g.createImageData(s.width, s.height);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = rnd() * 255;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const [, q] = makeCanvas(w, h);
  q.imageSmoothingQuality = "high";
  q.drawImage(s, 0, 0, w, h);
  const d = q.getImageData(0, 0, w, h).data;
  return Float32Array.from({ length: w * h }, (_, i) => d[i * 4] / 255);
}

/** 흰 바탕이거나 투명한 도장 그림 -> 잉크 자국 (투명 배경) */
export async function inked(src: string): Promise<string> {
  const img = await loadImage(src);
  const w = 360;
  const h = Math.round((w * img.naturalHeight) / img.naturalWidth);
  const [c, g] = makeCanvas(w, h);
  g.drawImage(img, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h);
  const d = px.data;
  const big = blotch(w, h, 46, 7);
  const mid = blotch(w, h, 9, 21);
  const fine = blotch(w, h, 1.7, 53);
  const amount = new Float32Array(w * h);
  for (let i = 0; i < amount.length; i++) {
    const [r, gg, b, a] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2], d[i * 4 + 3]];
    amount[i] = Math.min(1, Math.max(0, ((r - (gg + b) / 2) / 110) * (a / 255))); // 붉은 만큼
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      const v = amount[i];
      if (!v) {
        d[p + 3] = 0;
        continue;
      }
      // 획의 가장자리에 잉크가 몰려 진함
      const inner = (amount[Math.max(0, i - 4)] + amount[Math.min(amount.length - 1, i + 4)] + amount[Math.max(0, i - w * 4)] + amount[Math.min(amount.length - 1, i + w * 4)]) / 4;
      const rim = Math.min(1, (1 - inner) * 1.6);
      const press = 0.86 + (x / w - 0.5) * 0.2 - (y / h - 0.5) * 0.12; // 오른쪽 위를 더 세게 누름
      const dry = Math.max(0, fine[i] * 0.62 + mid[i] * 0.5 + big[i] * 0.3 - 0.94) * 4.2;
      const k = Math.max(0, Math.min(1, press + rim * 0.2 + big[i] * 0.12 - dry));
      d[p] = 196 - rim * 34 - big[i] * 12;
      d[p + 1] = 26 - rim * 10;
      d[p + 2] = 44 - rim * 8;
      d[p + 3] = v * k * 255;
    }
  g.putImageData(px, 0, 0);
  return c.toDataURL();
}
