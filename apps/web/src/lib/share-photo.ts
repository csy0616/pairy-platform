"use client";

import { downloadBlob } from "@/lib/share";

export const fetchBlob = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error("사진을 불러오지 못했어요");
  return r.blob();
};

/** 이미지 파일로 공유. 공유창이 없는 기기에서는 파일로 저장 */
export async function shareImage(blob: Blob, name: string, text?: string): Promise<"shared" | "saved" | "aborted"> {
  const file = new File([blob], name, { type: blob.type || "image/jpeg" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "aborted";
    }
  }
  downloadBlob(blob, name);
  return "saved";
}
