"use client";

// 다이어리에 붙는 것 그리기. 화면도 저장 이미지도 이 함수들로 그려서 똑같이 나옴

import { drawCover, loadImage, makeCanvas } from "@/lib/image";
import { drawDeco, loadDecoFonts, type DecoItem } from "./booth/deco";
import { DIARY_ASPECT, TAPES, TAPE_H, frameBox, type DiaryDraft, type FrameId, type PaperId, type TapeId } from "./diary";

type G = CanvasRenderingContext2D;
type Img = (CanvasImageSource & { width: number; height: number }) | null;
const HAND = `"Nanum Pen Script", "Gaegu", "Yomogi", "Pretendard Variable", cursive`;

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
}
/** 가로 w 로 틀 + 사진. 왼쪽 위가 (0,0) */
export async function drawFrame(g: G, frame: FrameId, aspect: number, photo: Img, caption: string, w: number) {
  const { h, win } = frameBox(frame, aspect);
  const H = h * w;
  const r = { x: win.x * w, y: win.y * w, w: win.w * w, h: win.h * w };
  const picture = (radius: number) => {
    g.save();
    g.beginPath();
    g.roundRect(r.x, r.y, r.w, r.h, radius);
    g.clip();
    g.fillStyle = "#ddd7db";
    g.fillRect(r.x, r.y, r.w, r.h);
    if (photo) drawCover(g, photo, r.x, r.y, r.w, r.h);
    g.restore();
  };
  const box = (x: number, y: number, bw: number, bh: number, rad: number, fill: string | CanvasGradient) => {
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(x, y, bw, bh, rad);
    g.fill();
  };
  const grad = (x1: number, y1: number, x2: number, y2: number, ...c: string[]) => {
    const l = g.createLinearGradient(x1, y1, x2, y2);
    c.forEach((k, i) => l.addColorStop(i / (c.length - 1), k));
    return l;
  };

  if (frame === "digicam") {
    // 은색 콤팩트 디카의 뒷면
    box(0, 0, w, H, w * 0.12, grad(0, 0, w, H, "#fbfbfb", "#d6d7da", "#f1f1f2", "#bfc1c5"));
    g.strokeStyle = "#aeb0b5";
    g.lineWidth = w * 0.007;
    g.beginPath();
    g.roundRect(w * 0.012, w * 0.012, w * 0.976, H - w * 0.024, w * 0.112);
    g.stroke();
    box(r.x - w * 0.028, r.y - w * 0.028, r.w + w * 0.056, r.h + w * 0.056, w * 0.05, grad(0, r.y, 0, r.y + r.h, "#b8babf", "#ffffff"));
    box(r.x - w * 0.014, r.y - w * 0.014, r.w + w * 0.028, r.h + w * 0.028, w * 0.035, "#17151a");
    picture(w * 0.018);
    const cx = w * 0.815;
    box(w * 0.2, w * 0.055, w * 0.19, w * 0.09, w * 0.025, grad(0, 0, 0, w * 0.14, "#e9eaec", "#c5c7cb"));
    g.fillStyle = "#26232a";
    g.beginPath();
    g.arc(w * 0.255, w * 0.1, w * 0.03, 0, 7);
    g.fill();
    g.fillStyle = "#8d6df0";
    g.beginPath();
    g.arc(w * 0.248, w * 0.093, w * 0.009, 0, 7);
    g.fill();
    for (let i = 0; i < 4; i++) box(w * (0.68 + i * 0.066), w * 0.06, w * 0.06, w * 0.07, w * 0.012, grad(0, w * 0.06, 0, w * 0.13, "#ffffff", "#b4b6bb"));
    const knob = (x: number, y: number, rad: number, mark?: number) => {
      g.fillStyle = "#a3a5ab";
      g.beginPath();
      g.arc(x, y, rad * 1.13, 0, 7);
      g.fill();
      g.fillStyle = grad(x - rad, y - rad, x + rad, y + rad, "#ffffff", "#c3c5ca");
      g.beginPath();
      g.arc(x, y, rad, 0, 7);
      g.fill();
      if (!mark) return;
      g.fillStyle = "#6f7278";
      g.beginPath();
      g.moveTo(x - rad * 0.42, y + rad * 0.32 * mark);
      g.lineTo(x + rad * 0.42, y + rad * 0.32 * mark);
      g.lineTo(x, y - rad * 0.42 * mark);
      g.fill();
    };
    knob(cx - w * 0.06, w * 0.255, w * 0.042, 1);
    knob(cx, w * 0.53, w * 0.125);
    knob(cx, w * 0.53, w * 0.062);
    g.fillStyle = "#6f7278";
    g.font = `800 ${w * 0.036}px "Pretendard Variable", sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("SET", cx, w * 0.532);
    knob(cx - w * 0.06, w * 0.8, w * 0.042, -1);
    knob(cx + w * 0.085, w * 0.745, w * 0.028);
    return;
  }

  box(0, 0, w, H, frame === "stamp" ? 0 : w * 0.012, frame === "black" ? "#161416" : frame === "polaroid" ? grad(0, 0, w * 0.4, H, "#ffffff", "#f5f3f1") : "#ffffff");
  if (frame === "stamp") {
    // 우표 톱니: 가장자리를 반원으로 파냄
    g.save();
    g.globalCompositeOperation = "destination-out";
    const rad = w * 0.022;
    const nx = Math.round(w / (rad * 3.4));
    const ny = Math.round(H / (rad * 3.4));
    g.beginPath();
    const bite = (x: number, y: number) => {
      g.moveTo(x + rad, y);
      g.arc(x, y, rad, 0, 7);
    };
    for (let i = 0; i <= nx; i++) [0, H].forEach((y) => bite((i / nx) * w, y));
    for (let i = 0; i <= ny; i++) [0, w].forEach((x) => bite(x, (i / ny) * H));
    g.fill();
    g.restore();
  }
  picture(frame === "polaroid" ? w * 0.006 : 0);
  if (frame === "polaroid") {
    g.strokeStyle = "rgba(60,40,50,0.18)";
    g.lineWidth = w * 0.004;
    g.strokeRect(r.x, r.y, r.w, r.h);
  }
  if (caption && (frame === "polaroid" || frame === "black")) {
    let px = w * 0.115;
    await document.fonts.load(`${px}px "Nanum Pen Script"`, caption).catch(() => {});
    do g.font = `400 ${px}px ${HAND}`;
    while (g.measureText(caption).width > w * 0.88 && (px *= 0.93) > 6);
    g.fillStyle = frame === "black" ? "#ffffff" : "#3a3238";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(caption, w / 2, (r.y + r.h + H) / 2);
  }
}

/** 길이 w 인 마스킹 테이프 (살짝 비치고 양 끝이 뜯긴 모양) */
export function drawTape(g: G, tape: TapeId, w: number) {
  const { base, ink } = TAPES[tape];
  const h = w * TAPE_H;
  const r = rng(tape.length * 7919 + 13);
  g.save();
  g.beginPath();
  const teeth = 6;
  for (let i = 0; i <= teeth; i++) g[i ? "lineTo" : "moveTo"](r() * w * 0.022, (i / teeth) * h);
  for (let i = teeth; i >= 0; i--) g.lineTo(w - r() * w * 0.022, (i / teeth) * h);
  g.closePath();
  g.clip();
  g.globalAlpha = 0.88;
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  g.fillStyle = ink;
  g.globalAlpha = 0.92;
  if (tape === "blue") for (let x = 0; x < w; x += h * 0.42) g.fillRect(x, 0, h * 0.13, h);
  else if (tape === "check") {
    g.globalAlpha = 0.5;
    for (let x = 0; x < w; x += h * 0.5) g.fillRect(x, 0, h * 0.25, h);
    for (let y = 0; y < h; y += h * 0.5) g.fillRect(0, y, w, h * 0.25);
  } else {
    const gap = h * (tape === "lace" ? 0.34 : 0.42);
    g.beginPath();
    for (let y = gap / 3, row = 0; y < h + gap; y += gap / 1.6, row++)
      for (let x = row % 2 ? gap / 2 : 0; x < w + gap; x += gap) {
        g.moveTo(x + gap * 0.2, y);
        g.arc(x, y, gap * 0.2, 0, 7);
      }
    g.fill();
  }
  // 위아래 빛
  g.globalAlpha = 1;
  const l = g.createLinearGradient(0, 0, 0, h);
  l.addColorStop(0, "rgba(255,255,255,0.35)");
  l.addColorStop(0.3, "rgba(255,255,255,0)");
  l.addColorStop(1, "rgba(60,30,45,0.12)");
  g.fillStyle = l;
  g.fillRect(0, 0, w, h);
  g.restore();
}

export function drawPaper(g: G, paper: PaperId, w: number, h: number) {
  const u = w / 1000;
  const fill = (c: string) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
  };
  const lines = (step: number, color: string, vertical: boolean, horizontal: boolean, width = 1.6) => {
    g.strokeStyle = color;
    g.lineWidth = width * u;
    g.beginPath();
    const line = (x1: number, y1: number, x2: number, y2: number) => {
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
    };
    if (vertical) for (let x = step * u; x < w; x += step * u) line(x, 0, x, h);
    if (horizontal) for (let y = step * u; y < h; y += step * u) line(0, y, w, y);
    g.stroke();
  };
  const dots = (gap: number, rad: number, color: string, stagger = true) => {
    g.fillStyle = color;
    g.beginPath();
    for (let y = (gap / 2) * u, row = 0; y < h; y += gap * u * (stagger ? 0.5 : 1), row++)
      for (let x = (stagger && row % 2 ? gap : gap / 2) * u; x < w; x += gap * u) {
        g.moveTo(x + rad * u, y);
        g.arc(x, y, rad * u, 0, 7);
      }
    g.fill();
  };
  const r = rng(77);
  switch (paper) {
    case "grid":
      fill("#fffefc");
      return lines(50, "#e5e1e3", true, true);
    case "dot":
      fill("#fffefc");
      return dots(46, 2.6, "#cfc8cc", false);
    case "line":
      fill("#fffdf8");
      return lines(66, "#cfdced", false, true, 2);
    case "pink":
      fill("#fff3f6");
      for (let x = 0; x < w; x += 46 * u) {
        g.fillStyle = "#fbdbe4";
        g.fillRect(x, 0, 22 * u, h);
        g.fillStyle = "#f3aec2";
        g.fillRect(x + 30 * u, 0, 3 * u, h);
      }
      return;
    case "letter": {
      // 읽히지 않는 필기체 줄: 편지지 분위기만
      fill("#fbdde5");
      g.strokeStyle = "rgba(214,96,130,0.3)";
      g.lineWidth = 2.6 * u;
      g.lineCap = "round";
      for (let y = 70 * u; y < h; y += 92 * u) {
        let x = (30 + r() * 60) * u;
        while (x < w - 60 * u) {
          const end = Math.min(w - 20 * u, x + (50 + r() * 150) * u);
          g.beginPath();
          g.moveTo(x, y);
          while (x < end) {
            // 오른쪽으로 기운 획: 가끔 위로 뻗거나(l · h) 아래로 고리(g · y)
            const s = (9 + r() * 15) * u;
            const kind = r();
            const up = (kind > 0.82 ? 44 : 10 + r() * 12) * u;
            g.quadraticCurveTo(x + s * 0.5, y - up * 0.3, x + s * 0.55 + up * 0.35, y - up);
            g.quadraticCurveTo(x + s * 0.2 + up * 0.1, y - up * 1.05, x + s * 0.5, y - 2 * u);
            if (kind < 0.12) g.bezierCurveTo(x + s * 0.3, y + 34 * u, x - s * 0.4, y + 32 * u, x + s, y - 2 * u);
            else g.quadraticCurveTo(x + s * 0.62, y + 5 * u, x + s, y - 2 * u);
            x += s;
          }
          g.stroke();
          x += (20 + r() * 14) * u;
        }
      }
      return;
    }
    case "denim": {
      fill("#86a9cb");
      // 비스듬한 능직
      g.lineWidth = 2.4 * u;
      for (let i = -h; i < w; i += 7 * u) {
        g.strokeStyle = `rgba(${r() > 0.5 ? "255,255,255" : "40,72,118"},${0.12 + r() * 0.22})`;
        g.beginPath();
        g.moveTo(i, h);
        g.lineTo(i + h, 0);
        g.stroke();
      }
      g.strokeStyle = "rgba(252,238,214,0.9)";
      g.lineWidth = 5 * u;
      g.setLineDash([22 * u, 13 * u]);
      g.strokeRect(28 * u, 28 * u, w - 56 * u, h - 56 * u);
      g.setLineDash([]);
      return;
    }
    case "choco":
      fill("#4b3937");
      return dots(92, 11, "#f7c6d3");
    case "rose":
      fill("#fbe5eb");
      return dots(96, 11, "#543c3f");
  }
}

const papers = new Map<PaperId, string>();
export function paperUrl(paper: PaperId) {
  if (!papers.has(paper)) {
    const [c, g] = makeCanvas(720, 720 / DIARY_ASPECT);
    drawPaper(g, paper, c.width, c.height);
    papers.set(paper, c.toDataURL("image/png"));
  }
  return papers.get(paper)!;
}

/** 한 장을 이미지로 */
export async function diaryImage(draft: DiaryDraft, urls: Record<string, string>, width = 1200) {
  const [c, g] = makeCanvas(width, width / DIARY_ASPECT);
  await Promise.all([loadDecoFonts(), document.fonts.ready]);
  drawPaper(g, draft.paper, c.width, c.height);
  await drawDeco(g, { items: [], strokes: draft.strokes }, c.width, c.height);
  for (const it of draft.items) {
    if (it.kind !== "photo" && it.kind !== "tape") {
      await drawDeco(g, { items: [it as DecoItem], strokes: [] }, c.width, c.height);
      continue;
    }
    const w = it.size * c.width;
    const h = it.kind === "photo" ? frameBox(it.frame, it.aspect).h * w : TAPE_H * w;
    const [layer, l] = makeCanvas(Math.ceil(w), Math.ceil(h));
    if (it.kind === "photo") await drawFrame(l, it.frame, it.aspect, urls[it.photo_id] ? await loadImage(urls[it.photo_id]) : null, it.caption, w);
    else drawTape(l, it.tape, w);
    g.save();
    g.translate(it.x * c.width, it.y * c.height);
    g.rotate((it.rotation * Math.PI) / 180);
    g.shadowColor = "rgba(50,24,38,0.32)";
    g.shadowBlur = (it.kind === "photo" ? 16 : 4) * (width / 720);
    g.shadowOffsetY = (it.kind === "photo" ? 6 : 2) * (width / 720);
    g.drawImage(layer, -w / 2, -h / 2);
    g.restore();
  }
  return c;
}
