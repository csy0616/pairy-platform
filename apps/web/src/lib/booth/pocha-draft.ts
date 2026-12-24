"use client";

// 만들던 포카. 나갔다 오거나 새로고침해도 이어서 꾸미게 이 기기에만 하나 둠

import { idbGet, idbSet } from "@/lib/idb";
import { canvasBlob, loadImage, makeCanvas } from "@/lib/image";

const KEY = "pocha-draft";
type Work = { photo: HTMLCanvasElement | null };
let last: { owner: string; work: Work } | null = null; // 화면을 오갈 때는 메모리에서 바로
let timer: ReturnType<typeof setTimeout> | undefined;
const blobs = new WeakMap<HTMLCanvasElement, Promise<Blob>>(); // 사진은 바뀔 때만 다시 압축

/** owner: 같은 기기에서 다른 사람이 로그인하면 보여 주지 않음 */
export function keepPocha<T extends Work>(owner: string, work: T) {
  last = { owner, work };
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const { photo, ...rest } = work;
    if (!photo) return;
    if (!blobs.has(photo)) blobs.set(photo, canvasBlob(photo, "image/jpeg", 0.94));
    await idbSet(KEY, { owner, rest, photo: await blobs.get(photo)! }).catch(() => {}); // 저장 공간이 없으면 메모리에만
  }, 400);
}
export async function loadPocha<T extends Work>(owner: string): Promise<T | null> {
  if (last) return last.owner === owner ? (last.work as T) : null;
  const d = await idbGet<{ owner: string; rest: Omit<T, "photo">; photo: Blob }>(KEY).catch(() => undefined);
  if (d?.owner !== owner) return null;
  const url = URL.createObjectURL(d.photo);
  try {
    const img = await loadImage(url);
    const [photo, g] = makeCanvas(img.naturalWidth, img.naturalHeight);
    g.drawImage(img, 0, 0);
    return { ...d.rest, photo } as unknown as T;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
