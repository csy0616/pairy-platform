"use client";

// 페어리 키링. 3D 모델을 각도별로 뽑아 둔 그림(public/keyring, 원본 docs/props-3d/keyring.py)을 흔들림에 맞춰 이어 그림
//   - 몸통은 정말로 돌아가서 옆면과 빛이 바뀌고, 날개는 따로 파닥임
//   - 액정 속 요정과 걸음 수는 실시간. 볼록한 유리 너머로 휘어 보이는 자리는 keyring-frames.json 에 적어 둠
//   - 끌면 따라오고 놓으면 흔들림. 누르면 톡. 안 보일 때는 멈춤

import { useEffect, useRef } from "react";
import FRAMES from "@/lib/keyring-frames.json";
import { MAX_YAW, nudge, rest, step, wingSpread } from "@/lib/keyring-motion";
import { KEYRINGS, useKeyring, type KeyringId } from "@/lib/keyring-store";
import { n } from "@/lib/format";
import { reducedMotion } from "@/lib/sfx";
import { cx } from "./ui";

type Frame = { x: number[]; y: number[]; h: number[][]; g: number[][] };
/** lcd = 액정 도트 크기 (정사각이면 동그란 액정), ink · heart = 숫자 칸 색 */
type Meta = { w: number; h: number; lcd: number[]; ink: string; heart: string; f: Frame[] };
const META = FRAMES as Record<KeyringId, Meta>;
const BODY = 29; // 몸통 2도 간격
const WING = 15; // 날개 4도 간격
/** 그림 바깥 여백 (흔들려도 안 잘리게). 그림 폭의 몇 배 */
const PAD = { x: 0.13, top: 0.1, bottom: 0.1 };
/** 고리를 건 자리 */
const HOOK = 0.02;
const DIGIT_W = [7, 3, 7, 7, 7, 7, 7, 7, 7, 7, 2]; // 0~9 와 쉼표

export const keyringRatio = (id: KeyringId) => (1 + PAD.x * 2) / (META[id].h / META[id].w + PAD.top + PAD.bottom);

type Art = { body: HTMLImageElement; wing: HTMLImageElement; still: HTMLImageElement; shadow: HTMLImageElement; fairy: HTMLImageElement; digits: HTMLImageElement };
const cache = new Map<KeyringId, Partial<Art>>();
/** 정지 그림부터 받고, 도는 그림은 뒤이어 받음 */
function load(id: KeyringId, onReady: () => void) {
  const a = cache.get(id) ?? {};
  cache.set(id, a);
  const get = async (k: keyof Art, src: string) => {
    if (a[k]) return;
    const im = new Image();
    im.src = `/keyring/${src}`;
    await im.decode();
    a[k] = im;
  };
  const first = Promise.allSettled([get("still", `${id}-still.webp`), get("shadow", `${id}-shadow.webp`), get("fairy", `${id}-fairy.png`), get("digits", "digits.png")]);
  first.then(() => {
    onReady();
    return Promise.allSettled([get("body", `${id}.webp`), get("wing", `${id}-wing.webp`)]).then(onReady);
  });
  return a;
}

const poly = (c: number[], u: number, v: number) => c[0] + c[1] * u + c[2] * v + c[3] * u * v + c[4] * u * u + c[5] * v * v + c[6] * u * u * v + c[7] * u * v * v;
const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
};

/** 가늘게 뻗은 별빛. 한 번만 그려 두고 크기만 바꿔 씀 */
let ray: HTMLCanvasElement | null = null;
function rays() {
  if (ray) return ray;
  const [c, g] = canvas(160, 160);
  g.translate(80, 80);
  const core = g.createRadialGradient(0, 0, 0, 0, 0, 26);
  core.addColorStop(0, "rgba(255,255,255,1)");
  core.addColorStop(0.25, "rgba(255,252,240,.55)");
  core.addColorStop(1, "rgba(255,240,250,0)");
  g.fillStyle = core;
  g.fillRect(-80, -80, 160, 160);
  for (const [deg, len, wide] of [[14, 78, 2.6], [104, 62, 2.3], [59, 27, 1.7], [149, 27, 1.7]]) {
    g.save();
    g.rotate((deg * Math.PI) / 180);
    const l = g.createLinearGradient(-len, 0, len, 0);
    l.addColorStop(0, "rgba(255,255,255,0)");
    l.addColorStop(0.5, "rgba(255,255,255,1)");
    l.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = l;
    g.beginPath();
    g.moveTo(-len, 0);
    g.quadraticCurveTo(0, -wide, len, 0);
    g.quadraticCurveTo(0, wide, -len, 0);
    g.fill();
    g.restore();
  }
  return (ray = c);
}

/** 숫자는 흰 그림 하나. 키링마다 잉크 색을 입혀 둠 */
const inked = new Map<KeyringId, HTMLCanvasElement>();
function tinted(id: KeyringId, white: HTMLImageElement) {
  const had = inked.get(id);
  if (had) return had;
  const [c, g] = canvas(white.width, white.height);
  g.drawImage(white, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = META[id].ink;
  g.fillRect(0, 0, c.width, c.height);
  inked.set(id, c);
  return c;
}

/** 액정 속 도트 그림: 요정과 걸음 수 */
function drawLcd(g: CanvasRenderingContext2D, id: KeyringId, a: Partial<Art>, value: number | null, t: number, joy: number) {
  const { ink, heart } = META[id];
  const [w, h] = META[id].lcd;
  const round = h === w;
  g.clearRect(0, 0, w, h);
  const px = (x: number, y: number, c: string, s = 1) => {
    g.fillStyle = c;
    g.fillRect(x, y, s, s);
  };
  const HEART = ["11011", "11111", "01110", "00100"];
  const like = (x: number, y: number, c: string) => HEART.forEach((r, j) => [...r].forEach((q, i) => q === "1" && px(x + i, y + j, c)));
  if (a.fairy) {
    const flap = Math.floor(t * (joy > 0 ? 9 : 3.2)) % 2;
    const blink = t % 3.7 < 0.13;
    const hop = joy > 0 ? Math.round(3 * Math.abs(Math.sin(t * 9))) : Math.round(0.5 + 0.5 * Math.sin(t * 2.4));
    const y = Math.max(1, Math.round(h * 0.3 - 17)) + 1 - hop + (value === null ? 8 : 0);
    g.drawImage(a.fairy, (blink ? 2 : flap) * 36, 0, 36, 36, 18, Math.max(0, y), 36, 36);
    if (joy > 0) {
      const r = 1 - joy;
      like(8, Math.round(22 - r * 14), "#ffffff");
      like(59, Math.round(27 - r * 18), "#ffffff");
    }
  }
  if (value === null || !a.digits) return;
  const digits = tinted(id, a.digits);
  const s = n(value);
  const width = [...s].reduce((q, c) => q + DIGIT_W[c === "," ? 10 : Number(c)] + 1, -1);
  const total = width + 8;
  const x0 = Math.round((w - total) / 2);
  const y0 = h - (round ? 25 : 19);
  g.fillStyle = ink;
  g.fillRect(x0 - 5, y0, total + 10, 14);
  g.fillStyle = "#fff";
  g.fillRect(x0 - 4, y0 + 1, total + 8, 12);
  for (const [cx0, cy0] of [[x0 - 5, y0], [x0 + total + 4, y0], [x0 - 5, y0 + 13], [x0 + total + 4, y0 + 13]]) g.clearRect(cx0, cy0, 1, 1);
  like(x0, y0 + 5, heart);
  let x = x0 + 8;
  for (const c of s) {
    const i = c === "," ? 10 : Number(c);
    g.drawImage(digits, i * 10, 0, DIGIT_W[i], 12, x, y0 + 2, DIGIT_W[i], 12);
    x += DIGIT_W[i] + 1;
  }
}

export function Keyring({
  id,
  value = null,
  pulse = 0,
  near = false,
  phase = 0,
  play = true,
  className,
}: {
  /** 없으면 내가 고른 모양 */
  id?: KeyringId;
  /** 액정에 나오는 걸음 수. null 이면 요정만 */
  value?: number | null;
  /** 바뀔 때마다 톡 흔들리고 요정이 폴짝 */
  pulse?: number;
  /** 맞대기를 기다리는 중: 더 자주 파닥이고 반짝임 */
  near?: boolean;
  /** 둘을 나란히 둘 때 흔들림이 겹치지 않게 (초) */
  phase?: number;
  /** 손으로 끌고 누르기 */
  play?: boolean;
  className?: string;
}) {
  const { keyring } = useKeyring();
  const kind = id ?? keyring;
  const box = useRef<HTMLCanvasElement>(null);
  const live = useRef({ value, near });
  const poke = useRef<(power?: number) => void>(() => {});

  useEffect(() => {
    live.current = { value, near };
  }, [value, near]);
  useEffect(() => {
    if (pulse > 0) poke.current(0.55);
  }, [pulse]);

  useEffect(() => {
    const el = box.current;
    const g = el?.getContext("2d");
    if (!el || !g) return;
    const m = META[kind];
    const still = reducedMotion();
    const [lcd, lg] = canvas(m.lcd[0], m.lcd[1]);
    const [top, tg] = canvas(m.w, m.h); // 몸통에만 빛줄기를 얹으려고 따로 그림
    const s = rest();
    s.roll = still ? 0 : 0.16 * (phase ? -1 : 1);
    let raf = 0;
    let shown = false;
    let last = 0;
    let flutterAt = -9;
    let nextFlutter = 1.4 + phase;
    let joyAt = -9;
    let drag: { x: number; y: number; roll: number; yaw: number; moved: boolean } | null = null;
    const hold = { roll: 0, yaw: 0 };

    const paint = (t: number) => {
      const W = el.width;
      const k = W / (m.w * (1 + PAD.x * 2)); // 그림 1픽셀이 화면에서 몇 픽셀인지
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, W, el.height);
      const place = () => {
        g.setTransform(k, 0, 0, k, k * m.w * (PAD.x + 0.5), k * (m.w * PAD.top + m.h * HOOK));
        g.rotate(s.roll);
        g.translate(-m.w / 2, -m.h * HOOK);
      };
      const { value: v, near: close } = live.current;
      const at = (Math.max(-MAX_YAW, Math.min(MAX_YAW, s.yaw)) + MAX_YAW) / (MAX_YAW * 2);
      const fi = at * (WING - 1);
      const i0 = Math.min(WING - 2, Math.floor(fi));
      const ft = fi - i0;
      const [fa, fb] = [m.f[i0], m.f[i0 + 1]];
      const mix = (p: number, q: number) => p + (q - p) * ft;
      const cxs = fa.x.map((q, i) => mix(q, fb.x[i]));
      const cys = fa.y.map((q, i) => mix(q, fb.y[i]));

      // 벽에 진 그림자. 기울면 더 멀어짐
      if (a.shadow) {
        const p = (20 / 160) * m.w;
        place();
        g.globalAlpha = 0.3;
        g.drawImage(a.shadow, -p + 16 + s.roll * 60, -p + 26, m.w + p * 2, m.h + p * 2);
        g.globalAlpha = 1;
      }
      place();
      if (!a.body || !a.wing) {
        if (a.still) g.drawImage(a.still, 0, 0, m.w, m.h);
      } else {
        // 날개: 좌우를 따로, 몸통에 붙은 자리를 축으로 접었다 폄
        const since = t - flutterAt;
        const flutter = since < 0.9 ? Math.sin((since / 0.9) * Math.PI) : 0;
        const spread = still ? 1 : wingSpread(t, flutter);
        const wi = Math.round(fi);
        const dw = (fi - wi) * 4; // 가까운 각도 그림을 쓰고 모자란 만큼은 폭으로 맞춤
        const [sx, sy] = [(wi % 4) * m.w, Math.floor(wi / 4) * m.h];
        for (const side of [0, 1]) {
          const hx = mix(fa.h[side][0], fb.h[side][0]) * m.w;
          const hy = mix(fa.h[side][1], fb.h[side][1]) * m.h;
          const from = m.f[wi].h[side][0] * m.w;
          g.save();
          g.translate(hx, hy);
          g.scale(spread * (1 + (side ? -1 : 1) * dw * 0.006), 1 + (1 - spread) * 0.05);
          g.translate(-from, -m.f[wi].h[side][1] * m.h);
          const half = m.w / 2;
          g.drawImage(a.wing, sx + side * half, sy, half, m.h, side * half, 0, half, m.h);
          g.restore();
        }
        // 몸통: 앞뒤 각도 두 장을 가운데가 겹치게 밀어 섞음
        const bi = at * (BODY - 1);
        const b0 = Math.min(BODY - 2, Math.floor(bi));
        const bt = bi - b0;
        const mid = (f: Frame) => [poly(f.x, 0.5, 0.5), poly(f.y, 0.5, 0.5)];
        const [ma, mb] = [mid(fa), mid(fb)];
        const [ddx, ddy] = [((mb[0] - ma[0]) * m.w) / 2, ((mb[1] - ma[1]) * m.h) / 2];
        tg.setTransform(1, 0, 0, 1, 0, 0);
        tg.globalCompositeOperation = "source-over";
        tg.clearRect(0, 0, m.w, m.h);
        const one = (i: number, alpha: number, off: number) => {
          tg.globalAlpha = alpha;
          tg.drawImage(a.body!, (i % 6) * m.w, Math.floor(i / 6) * m.h, m.w, m.h, ddx * off, ddy * off, m.w, m.h);
        };
        one(b0, 1, bt);
        if (bt > 0.02) one(b0 + 1, bt, bt - 1);
        tg.globalAlpha = 1;
        // 가끔 유리와 금장을 훑고 지나가는 빛
        const cycle = close ? 2.6 : 5.4;
        const run = ((t + phase + 1.2) % cycle) / 1.15;
        if (run < 1 && !still) {
          const x = -0.35 * m.w + run * 1.7 * m.w;
          const l = tg.createLinearGradient(x, 0, x + m.w * 0.24, m.h * 0.16);
          l.addColorStop(0, "rgba(255,255,255,0)");
          l.addColorStop(0.42, "rgba(255,250,255,.42)");
          l.addColorStop(0.55, "rgba(255,250,240,.5)");
          l.addColorStop(1, "rgba(255,255,255,0)");
          tg.globalCompositeOperation = "source-atop";
          tg.fillStyle = l;
          tg.fillRect(0, 0, m.w, m.h);
        }
        g.drawImage(top, 0, 0);
      }

      // 액정: 볼록 유리에 휘어 보이는 만큼 잘게 나눠 붙임
      const joy = t - joyAt < 1.3 ? 1 - (t - joyAt) / 1.3 : 0;
      drawLcd(lg, kind, a, v, still ? 1 : t + phase, joy);
      const [cu, cv] = [6, 5];
      const [cw, ch] = [lcd.width / cu, lcd.height / cv];
      const base = g.getTransform();
      g.imageSmoothingEnabled = k < 0.9;
      for (let j = 0; j < cv; j++)
        for (let i = 0; i < cu; i++) {
          const [u0, v0, u1, v1] = [i / cu, j / cv, (i + 1) / cu, (j + 1) / cv];
          const p = (u: number, q: number) => [poly(cxs, u, q) * m.w, poly(cys, u, q) * m.h];
          const [o, r, d] = [p(u0, v0), p(u1, v0), p(u0, v1)];
          g.setTransform(base);
          g.transform((r[0] - o[0]) / cw, (r[1] - o[1]) / cw, (d[0] - o[0]) / ch, (d[1] - o[1]) / ch, o[0], o[1]);
          g.drawImage(lcd, i * cw, j * ch, cw, ch, 0, 0, cw + 0.06, ch + 0.06);
        }
      g.imageSmoothingEnabled = true;

      // 별빛: 그 각도에서 실제로 빛을 받는 자리에만
      if (!still && a.body) {
        g.setTransform(base);
        g.globalCompositeOperation = "lighter";
        const speed = Math.min(1, Math.abs(s.yawV) / 60);
        [fa, fb].forEach((f, q) =>
          f.g.forEach(([x, y, p], i) => {
            const tw = 0.5 + 0.5 * Math.sin(t * (close ? 7 : 3.1) + i * 2.4 + x * 9);
            const o = p * (q ? ft : 1 - ft) * (0.25 + 0.75 * tw) * (close ? 1 : 0.62 + 0.38 * speed);
            if (o < 0.05) return;
            const z = m.w * (0.1 + 0.13 * o) * (i ? 0.8 : 1.1);
            g.globalAlpha = Math.min(1, o * 1.25);
            g.drawImage(rays(), x * m.w - z / 2, y * m.h - z / 2, z, z);
          }),
        );
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";
      }
    };

    const tick = (now: number) => {
      const t = now / 1000;
      step(s, t + phase, last ? t - last : 0, drag?.moved ? hold : null);
      last = t;
      if (t + phase > nextFlutter && !drag) {
        flutterAt = t;
        nextFlutter = t + phase + (live.current.near ? 1.1 : 3.4 + Math.sin(t * 7) * 1.1);
      }
      paint(t);
      raf = requestAnimationFrame(tick);
    };
    const go = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      if (!shown || document.hidden) return;
      if (still) paint(1);
      else raf = requestAnimationFrame(tick);
    };
    const a = load(kind, () => still && go());

    const fit = () => {
      const w = Math.round(el.clientWidth * Math.min(2, devicePixelRatio || 1));
      if (!w) return;
      // 모양마다 키가 달라서 폭이 같아도 높이를 같이 확인
      const h = Math.round(w / keyringRatio(kind));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      if (still) paint(1);
    };
    const size = new ResizeObserver(fit);
    size.observe(el);
    const seen = new IntersectionObserver(([e]) => {
      shown = e.isIntersecting;
      go();
    });
    seen.observe(el);
    document.addEventListener("visibilitychange", go);

    poke.current = (power = 1) => {
      if (still) return;
      const t = performance.now() / 1000;
      nudge(s, s.rollV >= 0 ? 1 : -1, power);
      flutterAt = t;
      joyAt = t;
    };
    const down = (e: PointerEvent) => {
      if (still) return;
      drag = { x: e.clientX, y: e.clientY, roll: s.roll, yaw: s.yaw, moved: false };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 5) return;
      if (!drag.moved) {
        drag.moved = true;
        el.setPointerCapture(e.pointerId);
      }
      const r = dx / el.clientWidth;
      hold.roll = Math.max(-0.42, Math.min(0.42, drag.roll - r * 0.75));
      hold.yaw = Math.max(-MAX_YAW, Math.min(MAX_YAW, drag.yaw + r * 95));
    };
    const up = (e: PointerEvent) => {
      if (!drag) return;
      const tap = !drag.moved && e.type === "pointerup";
      drag = null;
      if (!tap) return;
      const b = el.getBoundingClientRect();
      nudge(s, e.clientX < b.left + b.width / 2 ? 1 : -1, 1);
      flutterAt = joyAt = performance.now() / 1000;
    };
    if (play) {
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    }
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", go);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      poke.current = () => {};
    };
  }, [kind, phase, play]);

  return (
    <canvas
      ref={box}
      role="img"
      aria-label={value === null ? `${KEYRINGS[kind]} 키링` : `${KEYRINGS[kind]} 키링, 오늘 ${n(value)}걸음`}
      className={cx("block w-full", play && "cursor-grab touch-pan-y select-none active:cursor-grabbing", className)}
      style={{ aspectRatio: keyringRatio(kind) }}
    />
  );
}
