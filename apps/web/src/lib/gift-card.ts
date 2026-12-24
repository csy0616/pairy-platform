"use client";

// 기념일 카드 한 장 (4:5). 화면에 보이는 것과 보내는 이미지가 같게 캔버스 하나로 그림

import { loadImage } from "@/lib/image";
import { OCCASIONS, type GiftId, type OccId } from "./occasions";

export const [CARD_W, CARD_H] = [1080, 1350];
export const CARD_MAX = 60;
const LOOK: Record<GiftId, { paper: string; ink: string; line: string }> = {
  xmas: { paper: "#fbf4e8", ink: "#7d1526", line: "#c8a467" },
  love: { paper: "#ffeef3", ink: "#c21e50", line: "#f3a3bd" },
  white: { paper: "#fbfdfc", ink: "#2f8f84", line: "#a8ddd4" },
  party: { paper: "#f5f0ff", ink: "#6a49c4", line: "#cdbcf5" },
  moon: { paper: "#fdf6e6", ink: "#22315f", line: "#cda35a" },
};
export async function giftCard(c: HTMLCanvasElement, id: OccId, text: string, from: string) {
  const o = OCCASIONS[id];
  const k = LOOK[o.gift];
  const lines = text.split("\n").slice(0, 3);
  const [box, lid, paper] = await Promise.all([`/gift/${o.gift}-box.webp`, `/gift/${o.gift}-lid.webp`, "/textures/paper.webp"].map((s) => loadImage(s)));
  await Promise.all([document.fonts.load('160px "Pairy Script"', o.title), document.fonts.load('700 60px "Gowun Batang"', text + from)]).catch(() => {});
  [c.width, c.height] = [CARD_W, CARD_H];
  const g = c.getContext("2d")!;
  g.fillStyle = k.paper;
  g.fillRect(0, 0, CARD_W, CARD_H);
  g.globalAlpha = 0.5;
  g.globalCompositeOperation = "multiply";
  g.drawImage(paper, 0, 0, CARD_W, CARD_H);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  g.strokeStyle = k.line;
  for (const [d, lw] of [[44, 5], [60, 1.5]]) {
    g.lineWidth = lw;
    g.strokeRect(d, d, CARD_W - d * 2, CARD_H - d * 2);
  }
  g.textAlign = "center";
  g.fillStyle = k.ink;
  let px = 172;
  do g.font = `${px}px "Pairy Script", cursive`;
  while (g.measureText(o.title).width > CARD_W - 200 && (px -= 6) > 60);
  g.fillText(o.title, CARD_W / 2, 292);
  // 선물과 그림자
  const [gw, gh] = [560, 542];
  const [gx, gy] = [(CARD_W - gw) / 2, 350];
  g.save();
  g.filter = "blur(16px)";
  g.fillStyle = "rgba(60,30,40,.28)";
  g.beginPath();
  g.ellipse(CARD_W / 2 + 6, gy + gh * 0.88, gw * 0.4, 34, -0.06, 0, 7);
  g.fill();
  g.restore();
  g.drawImage(box, gx, gy, gw, gh);
  g.drawImage(lid, gx, gy, gw, gh);
  g.fillStyle = k.ink;
  px = 60;
  do g.font = `700 ${px}px "Gowun Batang", serif`;
  while (Math.max(...lines.map((l) => g.measureText(l).width)) > CARD_W - 210 && --px > 30);
  const gap = px * 1.5;
  lines.forEach((l, i) => g.fillText(l, CARD_W / 2, 1052 - ((lines.length - 1) * gap) / 2 + i * gap));
  g.font = '400 38px "Gowun Batang", serif';
  g.globalAlpha = 0.8;
  if (from) g.fillText(`From. ${from}`, CARD_W / 2, 1236);
  g.globalAlpha = 1;
}
