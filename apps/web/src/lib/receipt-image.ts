"use client";

// 영수증 · 티켓 -> PNG (이미지로 저장 · 친구에게 자랑 · 스티커로 꾸미기). 화면과 같은 그리기를 쓰고 둘레에 여백만 더함

import { api } from "@/lib/api";
import { canvasBlob, loadImage, makeCanvas } from "@/lib/image";
import { drawDeco, type Deco } from "@/lib/booth/deco";
import { MEMO_TINTS, type MemoTint } from "@/lib/memo";
import type { Receipt } from "@/lib/receipt";
import { slipCanvas, slipOf, type SlipForm } from "@/lib/receipt-draw";

export async function receiptImage(r: Receipt, form: SlipForm = "receipt", tint: MemoTint = "pink"): Promise<Blob | null> {
  try {
    const paper = await slipCanvas(slipOf(r), form, tint, form === "ticket" ? 1200 : 860);
    const pad = 70;
    const [c, g] = makeCanvas(paper.width + pad * 2, paper.height + pad * 2);
    const t = MEMO_TINTS[tint];
    const bg = g.createLinearGradient(0, 0, c.width, c.height);
    bg.addColorStop(0, `color-mix(in srgb, ${t.base} 78%, ${t.deep})`);
    bg.addColorStop(1, `color-mix(in srgb, ${t.base} 60%, #ffffff)`);
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, c.height);
    g.shadowColor = "rgba(50,25,40,0.3)";
    g.shadowBlur = 34;
    g.shadowOffsetY = 14;
    g.drawImage(paper, pad, pad);
    return await new Promise((res) => c.toBlob((b) => res(b), "image/png"));
  } catch {
    return null;
  }
}

/** 영수증 · 티켓을 앨범에 저장. 바인더의 "영수증, 티켓" 칸에 꽂힘 */
export async function saveSlip(blob: Blob, deco?: Deco) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImage(url);
    const [c, g] = makeCanvas(img.naturalWidth, img.naturalHeight);
    g.drawImage(img, 0, 0);
    if (deco) await drawDeco(g, deco, c.width, c.height);
    return await api.savePhoto({ blob: await canvasBlob(c, "image/jpeg", 0.93), kind: "receipt", width: c.width, height: c.height });
  } finally {
    URL.revokeObjectURL(url);
  }
}
