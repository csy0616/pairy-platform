"use client";

// 컷 다시 만들기: 사진 필터 + 뒤 배경 바꾸기 (사람 둘레에는 하얀 빛 테두리)

import { canvasBlob, loadImage, makeCanvas } from "@/lib/image";
import { cutOutPerson } from "./cutout";
import { drawPattern, type PatternId } from "./patterns";
import { applyTone, type ToneId } from "./tone";

const people = new WeakMap<Blob, Promise<HTMLCanvasElement | null>>();

async function toCanvas(cut: Blob) {
  const url = URL.createObjectURL(cut);
  try {
    const img = await loadImage(url);
    const [c, g] = makeCanvas(img.naturalWidth, img.naturalHeight);
    g.drawImage(img, 0, 0);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}
/** 배경 · 필터를 바꿀 때마다 다시 오리지 않게 기억 */
function personOf(cut: Blob) {
  if (!people.has(cut)) {
    const p = toCanvas(cut).then((c) => cutOutPerson(c));
    people.set(cut, p);
    p.catch(() => people.delete(cut));
  }
  return people.get(cut)!;
}

/** found = 배경을 바꾼 컷 수. 사람이 안 보이는 컷은 필터만 */
export async function renderCuts(cuts: Blob[], { scene, tone }: { scene: PatternId | null; tone: ToneId }) {
  if (!scene && tone === "none") return { cuts, found: 0 };
  let found = 0;
  const out: Blob[] = [];
  for (const cut of cuts) {
    const person = scene ? await personOf(cut) : null;
    if (!scene || !person) {
      const c = await toCanvas(cut);
      applyTone(c, tone);
      out.push(await canvasBlob(c, "image/jpeg", 0.93));
      continue;
    }
    found++;
    const [top, tg] = makeCanvas(person.width, person.height);
    tg.drawImage(person, 0, 0);
    applyTone(top, tone);
    const [c, g] = makeCanvas(person.width, person.height);
    await drawPattern(g, scene, c.width, c.height);
    g.shadowColor = "#FFFFFF";
    for (const blur of [0.03, 0.012]) {
      g.shadowBlur = c.width * blur;
      g.drawImage(top, 0, 0);
    }
    g.shadowColor = "transparent";
    g.drawImage(top, 0, 0);
    out.push(await canvasBlob(c, "image/jpeg", 0.93));
  }
  return { cuts: out, found };
}

const small = new WeakMap<Blob, Promise<HTMLCanvasElement>>();
/** 필터 고르기 버튼에 쓰는 작은 미리보기 */
export async function toneThumb(cut: Blob, tone: ToneId) {
  if (!small.has(cut))
    small.set(
      cut,
      toCanvas(cut).then((c) => {
        const [s, g] = makeCanvas(132, 132);
        const k = Math.min(c.width, c.height) * 0.8;
        g.drawImage(c, (c.width - k) / 2, Math.max(0, c.height * 0.42 - k / 2), k, k, 0, 0, 132, 132);
        return s;
      }),
    );
  const [c, g] = makeCanvas(132, 132);
  g.drawImage(await small.get(cut)!, 0, 0);
  applyTone(c, tone);
  return c.toDataURL("image/jpeg", 0.8);
}
