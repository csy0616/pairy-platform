"use client";

// 컴퓨터로 볼 때 양옆 빈 곳: 눈이 쌓이면 눈사람이 생기고, 날이 저물면서 도트 전구 글씨에 불이 하나씩 켜짐
//   눈이 아닌 기념일에는 눈사람 대신 그날의 물건. 화면을 옮겨 다녀도 하던 데서 이어짐

import { useEffect, useRef, useState } from "react";
import { decor, dot, hat, rows } from "@/components/fairy/party";
import { OCCASIONS, type Fx, type GiftId, type OccId } from "@/lib/occasions";
import { flurry, snowArts } from "./Snow";

type G = CanvasRenderingContext2D;
type Side = "left" | "right";
const WORDS: Record<OccId | "snow", [string, string]> = {
  xmas: ["MERRY", "CHRISTMAS!"], newyear: ["HAPPY", "NEW YEAR!"], seollal: ["HAPPY", "NEW YEAR!"], valentine: ["HAPPY", "VALENTINE!"], white: ["SWEET", "WHITE DAY!"],
  chuseok: ["HAPPY", "CHUSEOK!"], halloween: ["HAPPY", "HALLOWEEN!"], birthday: ["HAPPY", "BIRTHDAY!"], snow: ["SNOWY", "DAY!"],
};
/** 낮 하늘 위 · 아래, 저녁 하늘 위 · 가운데 · 아래, 땅 */
const SKY: Record<GiftId, { day: [string, string]; dusk: [string, string, string]; land: [string, string] }> = {
  xmas: { day: ["#d6e3f3", "#f1f6fc"], dusk: ["#0f1838", "#27336a", "#6f5f9c"], land: ["#ffffff", "#bfd0ea"] },
  love: { day: ["#ffd9e5", "#fff3f7"], dusk: ["#3a1036", "#7c2458", "#e0708f"], land: ["#ffc2d6", "#d9668f"] },
  white: { day: ["#d3efe9", "#f6fcfa"], dusk: ["#0f3440", "#23686c", "#8fcfc0"], land: ["#ffffff", "#b5ded6"] },
  party: { day: ["#e2d8fb", "#f8f4ff"], dusk: ["#231544", "#4c3190", "#b877c4"], land: ["#d9c9ff", "#9070d4"] },
  moon: { day: ["#dbe2f4", "#fbf6ea"], dusk: ["#0f1838", "#2c3a72", "#c08a5a"], land: ["#8a7fb0", "#4a4680"] },
};
const LIGHT: Record<GiftId, string[]> = {
  xmas: ["#ff4b5f", "#ffd45c", "#4fdc8c", "#fff3d6"], love: ["#ff5f98", "#ffd0e2", "#ff3f5f"], white: ["#8ff0de", "#ffffff", "#ffb8d4"], party: ["#b79bff", "#ffd45c", "#ff8fc6", "#7fe6d6"], moon: ["#ffd45c", "#fff3d6", "#ff8f7a"],
};
// 5x7 도트 글씨
const FONT: Record<string, string> = {
  A: "01110 10001 10001 11111 10001 10001 10001", B: "11110 10001 10001 11110 10001 10001 11110", C: "01111 10000 10000 10000 10000 10000 01111", D: "11110 10001 10001 10001 10001 10001 11110", E: "11111 10000 10000 11110 10000 10000 11111",
  H: "10001 10001 10001 11111 10001 10001 10001", I: "111 010 010 010 010 010 111", K: "10001 10010 10100 11000 10100 10010 10001", L: "10000 10000 10000 10000 10000 10000 11111", M: "10001 11011 10101 10101 10001 10001 10001", N: "10001 11001 10101 10101 10011 10001 10001",
  O: "01110 10001 10001 10001 10001 10001 01110", P: "11110 10001 10001 11110 10000 10000 10000", R: "11110 10001 10001 11110 10100 10010 10001", S: "01111 10000 10000 01110 00001 00001 11110", T: "11111 00100 00100 00100 00100 00100 00100", U: "10001 10001 10001 10001 10001 10001 01110",
  V: "10001 10001 10001 10001 10001 01010 00100", W: "10001 10001 10001 10101 10101 11011 10001", Y: "10001 10001 01010 00100 00100 00100 00100", "!": "1 1 1 1 1 0 1", " ": "00 00 00 00 00 00 00",
};
type Bulb = { x: number; y: number; n: number };
function spell(word: string) {
  const out: Bulb[] = [];
  let x = 0;
  [...word].forEach((c, n) => {
    const r = FONT[c].split(" ");
    r.forEach((l, y) => [...l].forEach((q, i) => q === "1" && out.push({ x: x + i, y, n })));
    x += r[0].length + 1;
  });
  return { bulbs: out, wide: x - 1, letters: word.length };
}
const LONG = Math.max(...Object.values(WORDS).map(([a, b]) => Math.max(spell(a).wide, spell(b).wide)));

/** 켜진 전구와 번지는 빛 */
function glow(c: string) {
  const el = document.createElement("canvas");
  el.width = el.height = 96;
  const g = el.getContext("2d")!;
  const r = g.createRadialGradient(48, 48, 4, 48, 48, 48);
  r.addColorStop(0, `${c}cc`);
  r.addColorStop(0.3, `${c}55`);
  r.addColorStop(1, `${c}00`);
  g.fillStyle = r;
  g.fillRect(0, 0, 96, 96);
  return el;
}

const ball = (g: G, x: number, y: number, r: number, turn = 0) => {
  const R = Math.round(r);
  const w = Array.from({ length: R * 2 + 1 }, (_, j) => Math.round(Math.sqrt(Math.max(0, (R + 0.4) ** 2 - (j - R) ** 2)) * 1.06));
  rows(g, x, y - R * 2, w.map((n) => [-n, n] as [number, number]), (i, j) => {
    const d = (i * 0.72 + (j - R)) / R;
    return d > 0.86 ? "#a9c1e4" : d > 0.42 ? "#d3e1f5" : "#ffffff";
  });
  // 구르는 동안 보이는 자국
  if (turn) for (const a of [0, 2.1, 4.2]) dot(g, "#d3e1f5", x + Math.cos(a + turn) * R * 0.55, y - R + Math.sin(a + turn) * R * 0.55, 2, 2);
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const drop = (p: number, from: number) => {
  // 위에서 떨어져 두 번 튐
  const q = clamp(p);
  if (q < 0.5) return -from * (1 - (q * 2) ** 2);
  const b = (q - 0.5) * 2;
  return -Math.abs(Math.sin(b * Math.PI * 2)) * from * 0.16 * (1 - b);
};
/** 눈사람. s = 만들기 시작하고 몇 초 */
function snowman(g: G, x: number, y: number, s: number, t: number, start: number, santa: boolean, hop: number) {
  const roll = clamp(s / 1.7);
  const ease = 1 - (1 - roll) ** 2;
  const bx = start + (x - start) * ease;
  const up = Math.round(-Math.abs(Math.sin(clamp(hop) * Math.PI * 2)) * 7);
  ball(g, Math.round(bx), y + up, 5 + ease * 10, roll < 1 ? (x - start) * ease * 0.09 + 0.1 : 0);
  if (s < 1.8) return;
  ball(g, x, y - 26 + up + Math.round(drop((s - 1.8) / 0.75, 60)), 11);
  if (s < 2.6) return;
  const hy = y - 44 + up + Math.round(drop((s - 2.6) / 0.75, 70));
  // 팔: 가끔 손을 흔듦
  if (s > 4.4) {
    const wave = s > 6 && (Math.sin(t * 0.55) > 0.72 || hop < 1) ? Math.round(Math.sin(t * 11) * 2) : 0;
    const n = Math.round(clamp((s - 4.4) / 0.3) * 11);
    for (let i = 0; i < n; i++) {
      dot(g, "#6b4130", x - 12 - i, y - 34 + up + Math.round(i * 0.45), 1, 2);
      dot(g, "#6b4130", x + 12 + i, y - 34 + up - Math.round(i * (0.7 + wave * 0.14)), 1, 2);
    }
    if (n > 10) {
      dot(g, "#6b4130", x - 21, y - 34 + up + 1, 1, 3);
      dot(g, "#6b4130", x + 20, y - 34 + up - Math.round(8 * (0.7 + wave * 0.14)) - 3, 1, 3);
    }
  }
  ball(g, x, hy, 9);
  if (s > 3.5) {
    const shut = t % 4.2 < 0.14;
    for (const e of [-5, 3]) dot(g, "#2b2140", x + e, hy - 13 + (shut ? 1 : 0), 2, shut ? 1 : 3);
    for (const e of [-8, 6]) dot(g, "#ffb0c8", x + e, hy - 9, 2);
    for (const [a, b] of [[-4, -4], [-3, -3], [-1, -3], [1, -3], [3, -3]]) dot(g, "#2b2140", x + a, hy + b);
  }
  if (s > 3.8) rows(g, x, hy - 8, [[0, 5], [0, 7], [0, 3]], (i, j) => (j === 2 ? "#e0701f" : "#ff9234"));
  if (s > 4.1) for (const b of [-34, -29, -22]) dot(g, "#2b2140", x - 1, y + b + up, 2, 2);
  if (s > 4.8) {
    const c = santa ? ["#ea3350", "#ffffff"] : ["#6f8cf0", "#ffffff"];
    rows(g, x, hy - 1, [[-9, 9], [-9, 9], [-8, 8]], (i) => c[Math.floor((i + 30) / 3) % 2]);
    rows(g, x - 6, hy + 2, Array.from({ length: 9 }, () => [-2, 2] as [number, number]), (_, j) => c[Math.floor(j / 2) % 2]);
  }
  if (s > 5.2) hat(g, santa ? "santa" : "cone", x, hy - 20 + Math.round(drop((s - 5.2) / 0.6, 50)));
}

// 화면을 옮겨도 이어지게 여기에 기억
const kept: Record<string, { t: number; pile: Float32Array }> = {};
const N = 72;

export function Beside({ side, id, kind }: { side: Side; id: OccId | null; kind: Fx }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const poked = useRef(-9);
  const [at, setAt] = useState<number | null>(null); // 누를 수 있는 눈사람 자리
  const snow = kind === "snow";
  useEffect(() => {
    const el = ref.current!;
    const g = el.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isDark = () => document.documentElement.hasAttribute("data-dark");
    const gift: GiftId = id ? OCCASIONS[id].gift : "xmas";
    const [sky, lamps] = [SKY[gift], LIGHT[gift]];
    const text = kind === "rain" ? null : spell(WORDS[id ?? "snow"][side === "left" ? 0 : 1]);
    const glows = lamps.map(glow);
    const mem = (kept[`${side}-${id}-${kind}`] ??= { t: 0, pile: new Float32Array(N) });
    const { pile } = mem;
    // 언제 무엇이 나오는지 (초)
    const MAN = snow ? 11 : 1.2;
    const DUSK = snow ? 16.5 : 2.6;
    const LIT = DUSK + 3 + (side === "right" ? 5 * 0.28 : 0); // 왼쪽 낱말부터
    const FULL = snow ? 92 : 34;
    if (still) mem.t = 60;
    const arts = snow ? [snowArts(false), snowArts(true)] : null;
    const px = document.createElement("canvas");
    const pg = px.getContext("2d")!;
    const stars = Array.from({ length: 46 }, () => [Math.random(), Math.random() ** 1.5 * 0.6, Math.random() * 6.3, 0.6 + Math.random()]);
    let [w, h, cell, step] = [0, 0, 0, 4];
    let fall: ReturnType<typeof flurry> | null = null;
    const fit = () => {
      const dpr = Math.min(1.5, devicePixelRatio || 1);
      [w, h] = [el.clientWidth, el.clientHeight];
      el.width = w * dpr;
      el.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = Math.max(2.4, Math.min(8, (w - 48) / LONG));
      step = Math.max(2, Math.min(4, Math.floor(Math.min(w / 80, h / 190))));
      px.width = Math.ceil(w / step);
      px.height = 96;
      fall = arts && flurry(w, h);
      if (kind !== "rain") setAt(w / 2);
    };
    fit();
    addEventListener("resize", fit);

    let raf = 0;
    let last = 0;
    const draw = (dt: number) => {
      const t = (mem.t += dt);
      const come = still ? 1 : Math.min(1, t / 1.6);
      const night = isDark() ? 1 : text ? clamp((t - DUSK) / 3.2) : 0;
      const dusk = night * night * (3 - 2 * night);
      g.clearRect(0, 0, w, h);
      const wash = (stops: string[], alpha: number) => {
        if (alpha <= 0) return;
        const c = g.createLinearGradient(0, 0, 0, h);
        stops.forEach((s, i) => c.addColorStop(i / (stops.length - 1), s));
        g.globalAlpha = alpha;
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        g.globalAlpha = 1;
      };
      if (kind === "rain") wash(isDark() ? ["#141a26", "#222b3c"] : ["#d5dee9", "#eef2f7"], come);
      else {
        wash(sky.day, come * (1 - dusk));
        wash(sky.dusk, dusk);
      }
      if (dusk > 0 && text) {
        g.fillStyle = "#fff";
        for (const [a, b, c, r] of stars) {
          g.globalAlpha = dusk * (0.35 + 0.45 * Math.sin(t * 1.4 + c));
          if (g.globalAlpha > 0.02) g.fillRect(a * w, b * h, r, r);
        }
        g.globalAlpha = 1;
      }

      if (text) {
        // 줄 전구: 위에서 늘어짐
        const hang = clamp((t - DUSK + 1.4) / 1.4);
        const sag = (x: number) => -34 + hang * (30 + Math.sin((((x / w) * 2) % 1) * Math.PI) * 46);
        g.strokeStyle = dusk > 0.5 ? "#0b1024" : "#4a5876";
        g.lineWidth = 1.6;
        g.beginPath();
        for (let x = 0; x <= w; x += 8) g.lineTo(x, sag(x));
        g.stroke();
        const many = Math.round(w / 38);
        for (let i = 0; i <= many; i++) {
          const x = ((i + 0.5) / many) * w;
          const y = sag(x);
          const on = t > LIT - 1.6 + (i / many) * 1.2;
          const c = i % lamps.length;
          const lit = on ? 0.62 + 0.38 * Math.sin(t * 2.4 + i * 1.7) : 0;
          if (lit) {
            g.globalCompositeOperation = dusk > 0.4 ? "lighter" : "source-over";
            g.globalAlpha = lit * 0.8;
            g.drawImage(glows[c], x - 26, y - 18, 52, 52);
            g.globalCompositeOperation = "source-over";
            g.globalAlpha = 1;
          }
          g.fillStyle = "#39435f";
          g.fillRect(x - 2.5, y - 1, 5, 5);
          g.fillStyle = on ? lamps[c] : "#8d99b4";
          g.beginPath();
          g.ellipse(x, y + 9, 4, 6, 0, 0, 7);
          g.fill();
          g.fillStyle = "rgba(255,255,255,.75)";
          g.fillRect(x - 2, y + 5.5, 1.6, 3.5);
        }

        // 도트 전구 글씨: 한 글자씩 깜빡이다 켜짐
        const [ox, oy] = [(w - text.wide * cell) / 2, Math.max(104, h * 0.25)];
        const show = clamp((t - DUSK) / 1.2);
        for (const b of text.bulbs) {
          const s = t - LIT - b.n * 0.28;
          const catching = s > 0 && s < 0.5 && Math.sin(s * 62) < 0; // 켜질 때 파르르
          const wave = 0.8 + 0.2 * Math.sin(t * 3.1 - (b.x + b.y) * 0.32);
          const lit = s > 0 && !catching ? (s < 0.75 ? 1.2 : wave) : 0;
          const [x, y] = [ox + (b.x + 0.5) * cell, oy + (b.y + 0.5) * cell];
          const c = b.n % lamps.length;
          if (lit) {
            g.globalCompositeOperation = dusk > 0.4 ? "lighter" : "source-over";
            g.globalAlpha = Math.min(1, lit * 0.62);
            const r = cell * 2.5;
            g.drawImage(glows[c], x - r, y - r, r * 2, r * 2);
            g.globalCompositeOperation = "source-over";
          }
          g.globalAlpha = lit ? 1 : show * 0.42;
          g.fillStyle = lit ? lamps[c] : dusk > 0.5 ? "#6d7ba6" : "#93a1bd";
          const q = cell * 0.84;
          g.beginPath();
          g.roundRect(x - q / 2, y - q / 2, q, q, cell * 0.26);
          g.fill();
          if (lit) {
            g.globalAlpha = Math.min(1, lit * 0.8);
            g.fillStyle = "#fff";
            g.beginPath();
            g.roundRect(x - q * 0.26, y - q * 0.28, q * 0.5, q * 0.46, cell * 0.14);
            g.fill();
          }
        }
        g.globalAlpha = 1;
      }

      const calm = t < 20 ? 1 : Math.max(0.55, 1 - (t - 20) / 30);
      if (fall && arts && !still)
        fall(g, dt, t, calm, [[arts[0], come * (1 - dusk)], [arts[1], come * dusk]], (a, add) => {
          const k = Math.floor(a * N);
          for (const [d, v] of [[-2, 0.3], [-1, 0.7], [0, 1], [1, 0.7], [2, 0.3]]) if (pile[k + d] !== undefined) pile[k + d] += add * v * 0.5 * Math.max(0, 1 - pile[k + d] / (FULL * 1.15));
        });

      if (kind === "rain") return;
      // 땅. 눈은 쌓이는 만큼, 다른 날은 낮은 언덕
      const rise = snow ? clamp(t / 13) ** 0.8 * FULL * 0.62 : FULL * come;
      const land = (x: number) => {
        const f = (x / w) * (N - 1);
        const i = Math.max(0, Math.min(N - 2, Math.floor(f)));
        const own = pile[i] + (pile[i + 1] - pile[i]) * (f - i);
        const c = (x - w / 2) / 90;
        return h - rise * (0.86 + 0.2 * Math.sin(x * 0.011 + (side === "left" ? 1 : 3.4)) + 0.32 * Math.exp(-c * c)) - (snow ? own * 0.4 : 0);
      };

      // 눈사람이나 그날의 물건
      const s = t - MAN;
      if (s > 0) {
        pg.clearRect(0, 0, px.width, px.height);
        const mid = Math.round(px.width / 2);
        const decorated = !!id && (side === "right" || !snow);
        if (snow && !decorated) snowman(pg, mid, 92, still ? 60 : s, t, side === "left" ? -14 : px.width + 14, id === "xmas", (t - poked.current) / 0.9);
        else if (decorated) {
          const grow = still ? 0 : Math.round(drop(s / 0.9, 90));
          const hop = Math.round(-Math.abs(Math.sin(clamp((t - poked.current) / 0.9) * Math.PI * 2)) * 6);
          decor(pg, OCCASIONS[id].decor, mid, 92 + grow + hop, t);
        }
        g.imageSmoothingEnabled = false;
        const y = Math.round(land(w / 2) + 7);
        g.fillStyle = "rgba(50,70,120,.2)";
        g.beginPath();
        g.ellipse(w / 2 + step * 2, y - 2, step * 17, step * 2.6, 0, 0, 7);
        g.fill();
        g.drawImage(px, 0, 0, px.width, 96, 0, y - 92 * step, px.width * step, 96 * step);
        g.imageSmoothingEnabled = true;
      }
      if (rise > 0.5) {
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= w + 6; x += 6) g.lineTo(x, land(x));
        g.lineTo(w, h);
        const c = g.createLinearGradient(0, h - FULL * 1.3, 0, h);
        c.addColorStop(0, sky.land[0]);
        c.addColorStop(1, sky.land[1]);
        g.shadowColor = "rgba(60,90,150,.45)";
        g.shadowBlur = 7;
        g.fillStyle = c;
        g.fill();
        g.shadowBlur = 0;
        if (dusk > 0) {
          g.globalAlpha = dusk * 0.17; // 저녁에는 땅도 어스름하게
          g.fillStyle = sky.dusk[1];
          g.fill();
          g.globalAlpha = 1;
        }
      }
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / 40) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      draw(dt);
    };
    const go = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (document.hidden) return;
      if (still) draw(0);
      else raf = requestAnimationFrame(tick);
    };
    go();
    document.addEventListener("visibilitychange", go);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", fit);
      document.removeEventListener("visibilitychange", go);
    };
  }, [side, id, kind, snow]);
  return (
    <>
      <canvas ref={ref} aria-hidden data-beside={side} className="absolute inset-0 size-full" />
      {at !== null && <button aria-hidden tabIndex={-1} className="beside-poke" style={{ left: at }} onClick={() => (poked.current = kept[`${side}-${id}-${kind}`]?.t ?? 0)} />}
    </>
  );
}
