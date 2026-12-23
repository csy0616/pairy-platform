"use client";

// 펼친 책 그리기: 제본은 화면과 저장 이미지가 같은 함수를 씀

import { loadImage, makeCanvas } from "@/lib/image";
import { COVER_EDGE, deskUrl, type BindId, type BookPrefs } from "./book";
import { PAGE_ASPECT, type DiaryDraft } from "./diary";
import { diaryImage, paperUrl } from "./diary-draw";

type G = CanvasRenderingContext2D;
/** 제본이 차지하는 폭 (쪽 가로 = 1). 가운데가 책등 */
export const BIND_W = 0.115;

/** 가로 w = 제본 폭. 책등은 한가운데 */
export function drawBinding(g: G, w: number, h: number, bind: BindId) {
  const c = w / 2;
  const u = w / 100;
  // 안쪽으로 말려 들어가는 그늘
  const s = g.createLinearGradient(0, 0, w, 0);
  s.addColorStop(0, "rgba(40,24,32,0)");
  s.addColorStop(0.5, "rgba(40,24,32,0.34)");
  s.addColorStop(1, "rgba(40,24,32,0)");
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(30,18,24,0.5)";
  g.fillRect(c - 0.8 * u, 0, 1.6 * u, h);
  g.lineCap = "round";
  if (bind === "thread") {
    g.lineWidth = 3.4 * u;
    for (let y = 9 * u; y < h - 20 * u; y += 46 * u) {
      g.strokeStyle = "rgba(40,24,32,0.35)";
      line(g, c + 1.2 * u, y + 2 * u, c + 1.2 * u, y + 30 * u);
      g.strokeStyle = "#FFF6F1";
      line(g, c, y, c, y + 28 * u);
    }
    return;
  }
  const wire = bind === "wire";
  const reach = (wire ? 27 : 33) * u; // 책등에서 구멍까지
  const thick = (wire ? 4.6 : 9) * u;
  const ys = wire ? Array.from({ length: Math.floor((h - 30 * u) / (21 * u)) }, (_, i) => 26 * u + i * 21 * u) : [0.1, 0.155, 0.21, 0.79, 0.845, 0.9].map((k) => k * h);
  const tone = wire ? ["#8F6F58", "#E9C9AC", "#FFF3E4", "#B98F70"] : ["#77737C", "#C9C7CF", "#FFFFFF", "#8B8791"];
  for (const y of ys) {
    for (const x of [c - reach, c + reach]) {
      g.fillStyle = "rgba(52,38,46,0.82)";
      g.beginPath();
      if (wire) g.roundRect(x - 3.4 * u, y - 4.2 * u, 6.8 * u, 8.4 * u, 1.4 * u);
      else g.arc(x, y, 7.4 * u, 0, 7);
      g.fill();
    }
    const ring = (dy: number) => {
      g.beginPath();
      g.moveTo(c - reach, y + dy);
      g.bezierCurveTo(c - reach * 0.7, y + dy - 13 * u, c + reach * 0.7, y + dy - 13 * u, c + reach, y + dy);
      g.stroke();
    };
    for (const dy of wire ? [-2.4 * u, 3.6 * u] : [0]) {
      g.strokeStyle = "rgba(40,24,32,0.28)";
      g.lineWidth = thick * 1.15;
      ring(dy + 5 * u);
      const m = g.createLinearGradient(c - reach, 0, c + reach, 0);
      m.addColorStop(0, tone[0]);
      m.addColorStop(0.22, tone[1]);
      m.addColorStop(0.42, tone[2]);
      m.addColorStop(0.62, tone[1]);
      m.addColorStop(1, tone[3]);
      g.strokeStyle = m;
      g.lineWidth = thick;
      ring(dy);
      g.strokeStyle = "rgba(255,255,255,0.75)";
      g.lineWidth = thick * 0.2;
      ring(dy - thick * 0.22);
    }
  }
}
function line(g: G, x0: number, y0: number, x1: number, y1: number) {
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
}

function cover(g: G, img: CanvasImageSource & { width: number; height: number }, w: number, h: number) {
  const k = Math.max(w / img.width, h / img.height);
  g.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
}

export type BookSide = { day: string; draft: DiaryDraft } | null;
/** 책상 위에 펼친 다이어리 한 장. left 가 없으면 왼쪽은 옆 장이 조금만 보임 */
export async function bookImage(book: BookPrefs, urls: Record<string, string>, right: BookSide, left?: BookSide) {
  const two = left !== undefined;
  const pw = two ? 1000 : 1080;
  const bleed = Math.round(pw * 0.14); // 종이 밖으로 나간 스티커
  const make = async (s: BookSide) => (s ? await diaryImage(s.draft, urls, pw, s.day, bleed) : null);
  const [R, L] = [await make(right), two ? await make(left) : null];
  const ph = Math.max(R?.height ?? 0, L?.height ?? 0, Math.round(pw / PAGE_ASPECT) + bleed * 2) - bleed * 2;
  const my = Math.round(pw * 0.13);
  const x = two ? Math.round(pw * 1.16) : Math.round(pw * 0.17); // 책등 자리
  const W = two ? x * 2 : x + pw + Math.round(pw * 0.1);
  const [c, g] = makeCanvas(W, ph + my * 2);
  const desk = await loadImage(deskUrl(book.desk)).catch(() => null);
  if (desk) cover(g, desk, c.width, c.height);
  // 표지
  const e = pw * 0.022;
  g.shadowColor = "rgba(40,20,30,0.42)";
  g.shadowBlur = pw * 0.05;
  g.shadowOffsetY = pw * 0.02;
  g.fillStyle = COVER_EDGE[book.cover];
  g.beginPath();
  g.roundRect(x - pw - e, my - e, pw * 2 + e * 2, ph + e * 2, pw * 0.03);
  g.fill();
  g.shadowColor = "transparent";
  const blank = await loadImage(paperUrl("white"));
  const page = (px: number, art: HTMLCanvasElement | null, side: 1 | -1) => {
    // 아래 쌓인 종이
    for (let i = 3; i >= 0; i--) {
      g.fillStyle = i ? (i % 2 ? "#EFEAEC" : "#FBF9FA") : "#FFFFFF";
      g.beginPath();
      g.roundRect(px + side * i * pw * 0.0032, my + i * pw * 0.0016, pw, ph, side > 0 ? [0, pw * 0.024, pw * 0.024, 0] : [pw * 0.024, 0, 0, pw * 0.024]);
      g.fill();
    }
    if (!art) {
      g.save();
      g.clip();
      g.drawImage(blank, px, my, pw, ph);
      g.restore();
    }
  };
  page(x - pw, L, -1);
  page(x, R, 1);
  if (L) g.drawImage(L, x - pw - bleed, my - bleed);
  if (R) g.drawImage(R, x - bleed, my - bleed);
  const bw = pw * BIND_W;
  g.save();
  g.translate(x - bw / 2, my);
  drawBinding(g, bw, ph, book.bind);
  g.restore();
  return c;
}
