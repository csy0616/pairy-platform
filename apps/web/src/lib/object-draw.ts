"use client";

// 평범한 종이 그리기: 영수증 · 플리 · 주문표 · 쪽지 전단 · 달력 한 칸 · 대출 카드 · 겹친 종이 (u = 가로의 1/100)
//   물건은 진짜처럼, 말은 짧게. 장식을 더하지 않고 구김 · 찍힌 글씨 · 손글씨로만 표정을 줌

import { makeCanvas } from "@/lib/image";
import { MEMO_TINTS, playRows, readDay, shopRows, type Memo } from "./memo";
import { EDIT, FANCY, HAND, MONO, PIXEL, SANS, SCRIPT, TYPE, barcode, crinkle, grain, line, paperOf, paragraph, penLine, penOf, put, seeded, torn, wrap, type G } from "./memo-draw";

type Tint = (typeof MEMO_TINTS)[Memo["tint"]];
type Art = Record<string, HTMLImageElement | null>;
const dark = (t: Tint) => t === MEMO_TINTS.black;
const hangul = (s: string) => /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(s);
const markerOf = (t: Tint) => (dark(t) ? "#F0AFC0" : t === MEMO_TINTS.pink || t === MEMO_TINTS.white ? "#D93D73" : t.deep);

/** 열로 찍은 글씨: 군데군데 잉크가 빠짐 */
export function printed(g: G, w: number, h: number, seed: number, draw: (g: G) => void) {
  const [c, k] = makeCanvas(w, h);
  draw(k);
  const r = seeded(seed);
  k.globalCompositeOperation = "destination-out";
  k.fillStyle = "rgba(0,0,0,0.5)";
  const u = w / 100;
  for (let i = 0; i < 1500; i++) k.fillRect(r() * w, r() * h, (0.1 + r() * 0.36) * u, 0.13 * u);
  // 헤드가 닳은 세로 줄
  k.fillStyle = "rgba(0,0,0,0.2)";
  for (let i = 0; i < 4; i++) k.fillRect(r() * w, 0, 0.3 * u, h);
  g.drawImage(c, 0, 0);
}
/** 고정폭 글씨. tall 은 영수증 합계처럼 세로로만 늘림 */
function mono(g: G, s: string, x: number, y: number, max: number, px: number, align: CanvasTextAlign = "left", tall = 1) {
  g.save();
  g.translate(x, y);
  g.scale(1, tall);
  line(g, s, 0, 0, max, px, MONO, 400, align);
  if (tall > 1) line(g, s, px * 0.035, 0, max, px, MONO, 400, align); // 두 번 찍어 굵게
  g.restore();
}
const dashes = (g: G, y: number, u: number) => {
  for (let x = 7; x < 92.4; x += 2.3) g.fillRect(x * u, y, 1.45 * u, 0.34 * u);
};
/** 위아래가 뜯긴 영수증 종이 */
export function thermalPaper(g: G, w: number, h: number, t: Tint, seed = 47) {
  const u = w / 100;
  g.beginPath();
  g.moveTo(0, 1.2 * u);
  for (let i = 0, n = 44; i < n; i++) {
    g.lineTo(((i + 0.5) * w) / n, 0);
    g.lineTo(((i + 1) * w) / n, 1.2 * u);
  }
  g.lineTo(w, h - 1.2 * u);
  for (let i = 44; i > 0; i--) {
    g.lineTo(((i - 0.5) * w) / 44, h);
    g.lineTo(((i - 1) * w) / 44, h - 1.2 * u);
  }
  g.closePath();
  g.fillStyle = dark(t) ? "#262325" : paperOf(t, 13);
  g.fill();
  crinkle(g, w, h, seed, dark(t) ? 0.16 : 0.34); // 주머니에서 꺼낸 정도로만
  grain(g, w, h, 0.05);
}
export type Thermal = { title: string; head: string[]; groups: [string, string][][]; bar?: number; total: [string, string]; note: string; code: string };
const ROW = 6.9;
/** 다 적었을 때 필요한 높이 (u) */
export const thermalHeight = (s: Thermal) => 32 + s.head.length * 5.4 + s.groups.reduce((n, l) => n + l.length * ROW + 6, 0) + (s.bar === undefined ? 0 : ROW) + 20 + 32;
/** 영수증 한 장. 남는 자리는 바코드가 길어지며 채움 */
/** loop 이 false 면 합계의 동그라미를 빼고 그림. 동그라미 자리를 돌려줌 */
export function thermal(g: G, w: number, h: number, t: Tint, s: Thermal, seed = 47, loop = true): PenLoop {
  const u = w / 100;
  const H = h / u;
  const spare = H - thermalHeight(s);
  const row = spare < 0 ? Math.max(3.6, ROW + spare / Math.max(1, s.groups.flat().length)) : ROW;
  const px = Math.min(4.9, row * 0.72);
  thermalPaper(g, w, h, t, seed);
  let y = 0;
  let totalAt = 0;
  printed(g, w, h, seed, (k) => {
    k.fillStyle = dark(t) ? "#F4EEED" : "#221F21";
    // 제목은 삐딱하게 한 번만 크게
    k.save();
    k.translate(49 * u, 23 * u);
    k.rotate(-0.05);
    line(k, s.title, 0, 0, 84 * u, (hangul(s.title) ? 17 : 24) * u, hangul(s.title) ? HAND : SCRIPT, 400, "center");
    k.restore();
    y = 32;
    for (const l of s.head) mono(k, l, 50 * u, (y += 5.4) * u, 86 * u, 4.2 * u, "center");
    for (const group of s.groups) {
      y += 3;
      dashes(k, y * u, u);
      y += 1.2;
      for (const [a, b] of group) {
        y += row;
        line(k, b, 93 * u, (y - row * 0.18) * u, 34 * u, px * u, MONO, 400, "right");
        const taken = b ? k.measureText(b).width + 3 * u : 0;
        line(k, a, 7 * u, (y - row * 0.18) * u, 86 * u - taken, px * u, MONO);
      }
      y += 1.8;
    }
    if (s.bar !== undefined) {
      y += ROW - 2;
      const on = Math.round(Math.min(100, s.bar) / 5);
      for (let i = 0; i < 20; i++) {
        const x = (7 + i * 3.35) * u;
        k.lineWidth = 0.3 * u;
        k.strokeStyle = k.fillStyle;
        if (i < on) k.fillRect(x, (y - 3.7) * u, 2.5 * u, 3.7 * u);
        else k.strokeRect(x + 0.15 * u, (y - 3.55) * u, 2.2 * u, 3.4 * u);
      }
      mono(k, `${s.bar}%`, 93 * u, (y - 0.2) * u, 18 * u, 4.9 * u, "right");
      y += 2;
    }
    y += 3;
    dashes(k, y * u, u);
    y += 14;
    totalAt = y;
    mono(k, s.total[0], 7 * u, y * u, 34 * u, 6.4 * u, "left", 1.9);
    mono(k, s.total[1], 93 * u, y * u, 52 * u, 8.6 * u, "right", 1.9);
    y += 6;
    const foot = H - 8;
    const long = Math.max(8, foot - y - 5);
    barcode(k, s.code, { x: 12 * u, y: y * u, w: 76 * u, h: long * u });
    mono(k, s.note, 50 * u, (foot + 1.8) * u, 84 * u, 3.7 * u, "center");
  });
  // 합계에 펜으로 동그라미
  g.font = `400 ${8.6 * u}px ${MONO}`;
  const wide = Math.min(52 * u, g.measureText(s.total[1]).width);
  const ring: PenLoop = [93 * u - wide / 2, (totalAt - 5) * u, wide / 2 + 4.6 * u, 8.6 * u, markerOf(t), 0.75 * u, 5];
  if (loop) penLoop(g, ring);
  return ring;
}
/** 한 바퀴 반 도는 펜 동그라미 */
export type PenLoop = [x: number, y: number, rx: number, ry: number, color: string, wide: number, seed: number];
/** upto = 어디까지 그었는지 (0~1) */
export function penLoop(g: G, [x, y, rx, ry, color, wide, seed]: PenLoop, upto = 1) {
  const r = seeded(seed * 71);
  r();
  const pts = Array.from({ length: 19 }, (_, i) => {
    const a = -2.5 + (i / 18) * 8.6;
    const k = 0.93 + i * 0.009 + (r() - 0.5) * 0.04;
    return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k + (i - 9) * 0.05 * wide] as const;
  });
  penLine(g, pts, wide, color, seed, upto);
}

const time = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
type Draw = (g: G, m: Memo, w: number, h: number, t: Tint, art: Art) => void;
export const OBJECTS = {
  // 영수증: "떡볶이 4,500"
  shop(g, m, w, h, t) {
    const { rows, total } = shopRows(m.text);
    const list = rows.length ? rows : [{ name: "좋은 하루", price: 0 }];
    thermal(g, w, h, t, {
      title: m.title || "Receipt",
      head: ["PAIRY MART 페어리점"],
      groups: [list.map((r) => [r.name, r.price === null ? "" : r.price.toLocaleString("ko-KR")])],
      total: ["합계", total ? `${total.toLocaleString("ko-KR")}원` : "무료"],
      note: "교환 및 환불은 안 돼요",
      code: `${m.title}${total}pairy`.slice(0, 13),
    });
  },
  // 플리 영수증: "첫눈 - 페어리 3:13". 시간은 더해서 합계로
  playlist(g, m, w, h, t, art) {
    const rows = playRows(m.text);
    const list = rows.length ? rows : [{ name: "노래를 적어 주세요", sec: null }];
    const sum = rows.reduce((n, r) => n + (r.sec ?? 0), 0);
    thermal(g, w, h, t, {
      title: m.title || "Playlist",
      head: ["지금 내 귀에 있는 것"],
      groups: [list.map((r, i) => [`${String(i + 1).padStart(2, "0")} ${r.name}`, r.sec === null ? "" : time(r.sec)])],
      total: [`${rows.length}곡`, sum ? time(sum) : "∞"],
      note: "크게 들어 주세요",
      code: `${m.title}${sum}playlist`.slice(0, 13),
    }, 83);
    const u = w / 100;
    put(g, art.earphones, 80 * u, h - 27 * u, 46 * u, 12);
  },

  // 주문표: 묶음에서 뜯은 종이, 칸마다 손글씨, 도장 번호, 컵 자국
  diner(g, m, w, h, t) {
    const u = w / 100;
    const ink = dark(t) ? "#E9DFE0" : t === MEMO_TINTS.pink ? "#37506B" : t.ink;
    g.beginPath();
    g.moveTo(0, 1.6 * u);
    torn(g, 0, 1.6 * u, w, 1.6 * u, 0.55 * u, 12);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.closePath();
    g.fillStyle = dark(t) ? "#2A2628" : "#FBF8F4";
    g.fill();
    g.fillStyle = dark(t) ? "#383235" : `color-mix(in srgb, ${t.base} 82%, #ffffff)`;
    g.fillRect(0, 43 * u, w, h - 72 * u);
    crinkle(g, w, h, 19, dark(t) ? 0.25 : 0.6);
    grain(g, w, h, 0.06);
    printed(g, w, h, 9, (k) => {
      k.fillStyle = k.strokeStyle = ink;
      const title = m.title || "Order, please";
      const kor = penOf(title) === HAND;
      line(k, title, 6 * u, 23.5 * u, 86 * u, (kor ? 15 : 25) * u, kor ? EDIT : FANCY);
      k.lineWidth = 0.34 * u;
      k.strokeRect(6 * u, 28.5 * u, 88 * u, 11.5 * u);
      for (const [x, s] of [[6, "TABLE"], [28, "GUESTS"], [48, "MOOD"]] as const) {
        if (x > 6) k.fillRect(x * u, 28.5 * u, 0.3 * u, 11.5 * u);
        line(k, s, (x + 1.6) * u, 32 * u, 17 * u, 2.9 * u, TYPE);
      }
      k.fillRect(66 * u, 28.5 * u, 0.3 * u, 11.5 * u);
      const rows = Math.floor((h / u - 72) / 10.6);
      for (let i = 0; i <= rows; i++) k.fillRect(6 * u, (43 + i * ((h / u - 72) / rows)) * u, 88 * u, 0.28 * u);
      for (const x of [15, 72]) k.fillRect(x * u, 43 * u, 0.28 * u, h - 72 * u);
      line(k, "TOTAL", 69 * u, h - 19 * u, 24 * u, 5 * u, TYPE, 400, "right");
      k.strokeRect(72 * u, h - 27 * u, 22 * u, 13 * u);
      line(k, "thank you, come hungry", 6 * u, h - 6 * u, 60 * u, 3.8 * u, TYPE);
    });
    // 도장 번호
    g.save();
    g.translate(68.5 * u, 38 * u);
    g.rotate(-0.03);
    g.fillStyle = "#D2453F";
    mono(g, "302-71", 0, 0, 24 * u, 6.8 * u, "left", 1.25);
    g.restore();
    const pen = dark(t) ? "#FFFFFF" : "#22324F";
    g.fillStyle = pen;
    for (const [x, s] of [[14, "2"], [37, "us"], [57, "10/10"]] as const) line(g, s, x * u, 38.6 * u, 12 * u, 8 * u, HAND, 400, "center");
    const { rows, total } = shopRows(m.text);
    const n = Math.floor((h / u - 72) / 10.6);
    const step = (h / u - 72) / n;
    const r = seeded(13);
    rows.slice(0, n).forEach((row, i) => {
      const y = (43 + (i + 0.78) * step + (r() - 0.5) * 1.2) * u;
      g.fillStyle = pen;
      line(g, "1", 10.5 * u, y, 7 * u, 8.6 * u, HAND, 400, "center");
      line(g, row.name, (17.5 + r() * 2) * u, y, 52 * u, 9.6 * u, HAND);
      if (row.price !== null) line(g, row.price.toLocaleString("ko-KR"), 92.6 * u, y, 19 * u, 8.6 * u, HAND, 400, "right");
    });
    if (total) {
      line(g, total.toLocaleString("ko-KR"), 91.5 * u, h - 17.6 * u, 18 * u, 9.6 * u, HAND, 400, "right");
      penLoop(g, [82.6 * u, h - 20.6 * u, 14 * u, 8 * u, markerOf(t), 0.8 * u, 8]);
    }
    // 컵 자국
    g.save();
    g.globalCompositeOperation = "source-atop";
    const [x, y] = [26 * u, h - 31 * u];
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = `rgba(150,100,62,${[0.2, 0.12, 0.09][i]})`;
      g.lineWidth = [0.7, 2, 0.35][i] * u;
      g.beginPath();
      g.arc(x, y, [16, 15.1, 13.7][i] * u, 0.5 + i * 0.2, 6.1 - i * 0.3);
      g.stroke();
    }
    g.restore();
  },

  // 떼어 가는 전단: 테이프로 붙인 복사지, 아래 쪽지마다 한마디. 몇 장은 이미 떼어 감
  tearoff(g, m, w, h, t) {
    const u = w / 100;
    const words = m.text.split("\n").map((l) => l.trim()).filter(Boolean);
    const list = words.length ? words : ["one nap", "a hug", "courage", "snacks", "day off"];
    const n = 7;
    const [top, cut, left, right] = [6, 57, 5, 95];
    const tw = (right - left) / n;
    const color = dark(t) ? "#2A2628" : paperOf(t, 16);
    const ink = dark(t) ? "#F4EEED" : "#1F1C1E";
    const gone = [2, 5];
    const sheet = (paint: (k: G) => void) => {
      const [c, k] = makeCanvas(w, h);
      paint(k);
      return c;
    };
    const body = sheet((k) => {
      k.fillStyle = color;
      k.fillRect(left * u, top * u, (right - left) * u, (cut - top) * u);
      const r = seeded(6);
      for (let i = 0; i < n; i++) {
        const x = left + i * tw;
        if (gone.includes(i)) {
          // 떼고 남은 자국
          k.beginPath();
          k.moveTo(x * u, (cut - 0.5) * u);
          torn(k, x * u, (cut + 0.6) * u, (x + tw) * u, (cut + 1 + r() * 2) * u, 1.2 * u, i + 4);
          k.lineTo((x + tw) * u, (cut - 0.5) * u);
          k.fill();
          continue;
        }
        k.save();
        k.translate((x + tw / 2) * u, cut * u);
        k.rotate([0.012, -0.02, 0, 0.016, -0.03, 0, 0.13][i]);
        if (i) {
          k.shadowColor = "rgba(40,24,32,0.4)";
          k.shadowBlur = 0.7 * u;
          k.shadowOffsetX = -0.3 * u;
        }
        k.fillStyle = color;
        k.fillRect((-tw / 2 + 0.2) * u, -0.6 * u, (tw - 0.4) * u, h - (cut + 5.4) * u);
        k.restore();
      }
      crinkle(k, w, h, 52, dark(t) ? 0.28 : 0.74);
      grain(k, w, h, 0.08);
      // 쪽지가 앞으로 말린 그늘
      const s = k.createLinearGradient(0, cut * u, 0, h);
      s.addColorStop(0, "rgba(40,24,32,0.16)");
      s.addColorStop(0.16, "rgba(40,24,32,0)");
      s.addColorStop(0.7, "rgba(255,255,255,0.14)");
      s.addColorStop(1, "rgba(40,24,32,0.1)");
      k.globalCompositeOperation = "source-atop";
      k.fillStyle = s;
      k.fillRect(0, cut * u, w, h);
    });
    g.drawImage(body, 0, 0);
    printed(g, w, h, 27, (k) => {
      k.fillStyle = ink;
      const title = m.title || "Take one";
      const kor = penOf(title) === HAND;
      const px = (kor ? 16 : 27) * u;
      k.font = `400 ${px}px ${EDIT}`;
      const lines = wrap(k, title, 80 * u).slice(0, 2);
      lines.forEach((l, i) => line(k, l, 9.4 * u, (lines.length > 1 ? 24 + i * 17 : 35) * u, 82 * u, lines.length > 1 ? Math.min(px, 19 * u) : px, EDIT));
      line(k, "free. take two if today was long", 10 * u, 51.6 * u, 80 * u, 4.2 * u, TYPE);
      for (let i = 0, j = 0; i < n; i++) {
        if (gone.includes(i)) continue;
        k.save();
        k.translate((left + (i + 0.5) * tw) * u, cut * u);
        k.rotate([0.012, -0.02, 0, 0.016, -0.03, 0, 0.13][i] + Math.PI / 2);
        line(k, list[j++ % list.length], 3.4 * u, 2.6 * u, h - (cut + 11) * u, 8.4 * u, EDIT);
        k.restore();
      }
    });
    // 반투명 테이프
    g.save();
    g.translate(50 * u, 6.4 * u);
    g.rotate(-0.045);
    g.shadowColor = "rgba(40,24,32,0.2)";
    g.shadowBlur = 0.8 * u;
    g.fillStyle = dark(t) ? "rgba(255,255,255,0.24)" : "rgba(236,226,206,0.72)";
    g.fillRect(-13 * u, -4 * u, 26 * u, 8.4 * u);
    g.shadowColor = "transparent";
    g.fillStyle = "rgba(255,255,255,0.34)";
    for (const [a, b] of [[-9, 0.7], [-2, 1.5], [6, 0.5]]) g.fillRect(a * u, -4 * u, b * u, 8.4 * u);
    g.restore();
  },

  // 달력 한 칸: 크게 확대해 기울인 달력. 지나간 날은 펜으로 지우고 그날에 동그라미
  dayzoom(g, m, w, h, t) {
    const u = w / 100;
    const { mo, day, y } = readDay(m.title);
    g.fillStyle = dark(t) ? "#282426" : paperOf(t, t === MEMO_TINTS.pink ? 34 : 24);
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 0.2);
    const ink = dark(t) ? "#F4EEED" : "#25222A";
    g.save();
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    g.translate(20 * u, 30 * u);
    g.rotate(-0.19);
    const [cw, ch] = [66 * u, 70 * u];
    g.fillStyle = ink;
    for (let i = -2; i < 4; i++) {
      g.fillRect(i * cw, -ch * 2, 0.75 * u, ch * 5);
      g.fillRect(-cw * 2, i * ch, cw * 5, 0.75 * u);
    }
    const start = new Date(Date.UTC(y, mo - 1, day));
    for (let r = -1; r < 2; r++)
      for (let c = -1; c < 2; c++) {
        const d = new Date(start.getTime() + (r * 7 + c) * 86400000).getUTCDate();
        const main = !r && !c;
        line(g, String(d), (c * cw) + 4 * u, r * ch + 15 * u, 26 * u, 14.5 * u, SANS, main ? 800 : 500);
        if (main) line(g, "일월화수목금토"[start.getUTCDay()] + "요일", cw - 4 * u, 8 * u, 24 * u, 4.6 * u, MONO, 400, "right");
        else if (r < 0 || (!r && c < 0)) {
          // 지나간 날
          const [x, yy] = [c * cw, r * ch];
          penLine(g, [[x + 12 * u, yy + ch - 14 * u], [x + 30 * u, yy + ch * 0.52], [x + cw - 9 * u, yy + 20 * u]], 1 * u, `color-mix(in srgb, ${ink} 62%, transparent)`, 6 + c + r);
          penLine(g, [[x + 14 * u, yy + 22 * u], [x + 34 * u, yy + ch * 0.5], [x + cw - 11 * u, yy + ch - 12 * u]], 1 * u, `color-mix(in srgb, ${ink} 62%, transparent)`, 9 + c + r);
        }
      }
    g.fillStyle = ink;
    const text = m.text.trim() || "오늘!";
    paragraph(g, text, { x: 5 * u, y: 21 * u, w: cw - 10 * u, h: ch - 28 * u }, 21 * u, { font: HAND, lead: 0.92 });
    // 형광펜 두 바퀴
    g.globalCompositeOperation = dark(t) ? "source-over" : "multiply";
    g.globalAlpha = 0.62;
    g.strokeStyle = dark(t) ? "#E9809F" : t === MEMO_TINTS.pink || t === MEMO_TINTS.white ? "#FF7FB0" : t.deep;
    g.lineWidth = 2.7 * u;
    g.lineCap = "round";
    g.beginPath();
    for (let i = 0; i <= 120; i++) {
      const a = -2.2 + (i / 120) * 12.1;
      const k = 1 + i * 0.0011 + Math.sin(a * 1.3) * 0.028;
      g.lineTo(cw / 2 + Math.cos(a) * 38 * u * k, ch / 2 + 2 * u + Math.sin(a) * 37 * u * k);
    }
    g.stroke();
    g.restore();
    crinkle(g, w, h, 34, dark(t) ? 0.16 : 0.26);
  },

  // 대출 카드: 뒤표지에 꽂혀 있던 카드. 한 줄에 하나씩 적으면 반납일 도장이 찍힘
  library(g, m, w, h, t) {
    const u = w / 100;
    const H = h / u;
    const ink = dark(t) ? "#EADFE1" : `color-mix(in srgb, ${t.deep} 72%, ${t.ink})`;
    g.fillStyle = paperOf(t, 58);
    g.beginPath();
    g.moveTo(9 * u, 0);
    g.lineTo(91 * u, 0);
    g.lineTo(w, 9 * u);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.lineTo(0, 9 * u);
    g.fill();
    crinkle(g, w, h, 29, dark(t) ? 0.24 : 0.62);
    grain(g, w, h, 0.1);
    const top = 41;
    const n = 9;
    const step = (H - top - 9) / n;
    printed(g, w, h, 41, (k) => {
      k.fillStyle = ink;
      const title = m.title || "still have it";
      line(k, title, 8 * u, 24 * u, 60 * u, (penOf(title) === HAND ? 13 : 12) * u, penOf(title) === HAND ? EDIT : TYPE);
      line(k, "please return, no rush", 8.4 * u, 30.6 * u, 60 * u, 3.9 * u, TYPE);
      line(k, "No.", 92 * u, 16.4 * u, 14 * u, 3.6 * u, TYPE, 400, "right");
      line(k, "1222", 92.4 * u, 25 * u, 18 * u, 8 * u, TYPE, 400, "right");
      line(k, "due", 8.4 * u, 39 * u, 16 * u, 3.8 * u, TYPE);
      line(k, "what", 35 * u, 39 * u, 20 * u, 3.8 * u, TYPE);
      for (const y of [33.8, 34.8]) k.fillRect(6 * u, y * u, 88 * u, 0.3 * u);
      for (let i = 0; i <= n; i++) k.fillRect(6 * u, (top + i * step) * u, 88 * u, 0.26 * u);
      k.fillRect(32 * u, 34.8 * u, 0.26 * u, (H - 43.8) * u);
    });
    const rows = m.text.split("\n").map((l) => l.trim()).filter(Boolean);
    const list = (rows.length ? rows : ["your charger", "my sleep", "that hoodie", "one long hug"]).slice(0, n);
    const r = seeded(37);
    const days = ["OCT 02", "OCT 19", "NOV 07", "NOV 24", "DEC 03", "DEC 12", "DEC 22", "DEC 31", "JAN 09"];
    list.forEach((s, i) => {
      const y = (top + (i + 0.74) * step) * u;
      // 비뚤게 찍힌 날짜 도장
      g.save();
      g.translate((7.6 + r() * 2.4) * u, y + (r() - 0.5) * 1.6 * u);
      g.rotate((r() - 0.5) * 0.13);
      g.globalAlpha = 0.7 + r() * 0.3;
      g.fillStyle = i % 3 === 1 ? markerOf(t) : dark(t) ? "#CFC3D8" : "#4B4668";
      mono(g, days[i], 0, 0, 22 * u, 5.6 * u, "left", 1.2);
      g.restore();
      g.fillStyle = dark(t) ? "#FFFFFF" : "#1F1A1D";
      line(g, s, (35 + r() * 2) * u, y + 0.4 * u, 57 * u, step * 0.92 * u, HAND);
      // 돌려받은 셈 치고 지운 첫 줄
      if (!i && list.length > 1) {
        const wide = Math.min(57 * u, g.measureText(s).width);
        penLine(g, [[34 * u, y - 1.6 * u], [36 * u + wide * 0.5, y - 2.8 * u], [38 * u + wide, y - 2 * u]], 0.7 * u, markerOf(t), 5);
      }
    });
    // 펀치 구멍
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    g.beginPath();
    g.arc(50 * u, 7 * u, 2.7 * u, 0, 7);
    g.fill();
    g.restore();
  },

  // 겹친 종이: 둥근 색종이를 놓고 비치는 종이를 한 장 덮음. 아래 장에 찍힌 제목이 어긋나 흐리게 비침
  vellum(g, m, w, h, t) {
    const u = w / 100;
    const H = h / u;
    const title = m.title || "stay in";
    const kor = penOf(title) === HAND;
    const text = m.text.trim() || "10 pm till noon\nblanket, cocoa\nno plans at all";
    const head = (k: G, color: string) => {
      k.fillStyle = color;
      line(k, title, 9 * u, (H - 21) * u, 84 * u, (kor ? 22 : 43) * u, kor ? EDIT : FANCY);
    };
    const [low, k] = makeCanvas(w, h);
    k.fillStyle = dark(t) ? "#6A4653" : t === MEMO_TINTS.pink ? "#F2B3C8" : `color-mix(in srgb, ${t.base} 48%, ${t.deep} 34%)`;
    k.beginPath();
    k.arc(63 * u, 61 * u, 34 * u, 0, 7);
    k.fill();
    k.save();
    k.translate(7 * u, -15 * u);
    k.rotate(-0.03);
    head(k, dark(t) ? "#F3E9EA" : "#3A2C34");
    k.restore();
    // 작게 줄였다 늘려 살짝 흐리게 (사파리에서도 같게)
    const [soft, q] = makeCanvas(w / 2.6, h / 2.6);
    q.imageSmoothingQuality = "high";
    q.drawImage(low, 0, 0, soft.width, soft.height);
    g.fillStyle = dark(t) ? "#262224" : "#FCFAF9";
    g.fillRect(0, 0, w, h);
    g.imageSmoothingQuality = "high";
    g.drawImage(soft, 0, 0, w, h);
    g.fillStyle = dark(t) ? "rgba(38,34,36,0.5)" : "rgba(253,251,250,0.46)";
    g.fillRect(0, 0, w, h);
    crinkle(g, w, h, 58, dark(t) ? 0.12 : 0.26);
    grain(g, w, h, 0.12);
    printed(g, w, h, 63, (p) => {
      head(p, dark(t) ? "#F8F1F0" : "#1E181B");
      paragraph(p, text, { x: 9 * u, y: 8 * u, w: 62 * u, h: 27 * u }, 6.2 * u, { font: penOf(text) === HAND ? EDIT : TYPE, align: "left", lead: 1.42 });
      p.save();
      p.translate(93.5 * u, 9 * u);
      p.rotate(Math.PI / 2);
      line(p, "pairy no. 22", 0, 0, 60 * u, 5 * u, PIXEL);
      p.restore();
    });
  },
} satisfies Partial<Record<Memo["style"], Draw>>;
