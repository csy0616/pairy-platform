"use client";

/** 주소(data: · blob: · https:) -> 다 불러온 이미지 */
export async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  if (/^https?:/.test(src)) img.crossOrigin = "anonymous"; // canvas 로 다시 저장할 수 있게
  img.src = src;
  await img.decode();
  return img;
}

export function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  const g = c.getContext("2d");
  if (!g) throw new Error("canvas 를 쓸 수 없어요");
  return [c, g] as const;
}

export const canvasBlob = (c: HTMLCanvasElement, type = "image/jpeg", quality = 0.9) =>
  new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("이미지를 만들지 못했어요"))), type, quality));

/** object-fit: cover 처럼 가운데를 잘라 채워 그리기 */
export function drawCover(
  g: CanvasRenderingContext2D,
  img: CanvasImageSource & { width: number; height: number },
  x: number,
  y: number,
  w: number,
  h: number,
  /** 위아래로 잘릴 때 남길 위치 0(위)~1(아래). 인물 사진은 0.5보다 작게 */
  focus = 0.5,
) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s;
  const sh = h / s;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) * focus, sw, sh, x, y, w, h);
}

/** 고른 사진을 긴 변 max px 로 줄임 (폰 사진의 회전 정보 · 위치 정보도 같이 사라짐) */
export async function resizeFile(file: Blob, max: number) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const [c, g] = makeCanvas(img.naturalWidth * s, img.naturalHeight * s);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const blobToBase64 = (b: Blob) =>
  new Promise<string>((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok((r.result as string).split(",")[1] ?? "");
    r.onerror = () => no(r.error);
    r.readAsDataURL(b);
  });
