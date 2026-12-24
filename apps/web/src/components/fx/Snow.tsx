"use client";

// 진짜처럼 내리는 눈: 여러 알이 뭉친 울퉁불퉁한 눈송이. 멀수록 작고 또렷하고 느리게, 가까우면 조금 크고 빠르게. 대부분 자잘함
//   흰 화면에서도 보이게 공기를 살짝 차갑게 물들이고, 눈송이 가장자리에 옅은 그늘을 둠

import { useEffect, useRef } from "react";

const S = 96;
const SHAPES = 7;
/** 또렷한 것 · 조금 흐린 것 · 흐린 것 */
export const snowArts = (dark: boolean) => [0, 0.45, 1].map((soft) => Array.from({ length: SHAPES }, () => clump(soft, dark)));
/** 뭉친 눈송이 하나. soft 0 또렷 ~ 1 초점이 나감 */
function clump(soft: number, dark: boolean) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const lean = Math.random() * 6.3;
  const long = 0.55 + Math.random() * 0.45;
  const bits = Array.from({ length: 5 + Math.floor(Math.random() * 7) }, (_, i) => {
    const a = Math.random() * 6.3;
    const d = i ? Math.random() ** 0.7 * 21 : 0;
    const [x, y] = [Math.cos(a) * d, Math.sin(a) * d * long];
    return { x: S / 2 + x * Math.cos(lean) - y * Math.sin(lean), y: S / 2 + x * Math.sin(lean) + y * Math.cos(lean), r: (i ? 6 + Math.random() * 9 : 13) * (1 + soft * 0.75), a: 0.55 + Math.random() * 0.45 };
  });
  const lay = (rgb: string, grow: number, alpha: number, dx: number) => {
    for (const b of bits) {
      const r = b.r * grow;
      const s = g.createRadialGradient(b.x + dx, b.y + dx, 0, b.x + dx, b.y + dx, r);
      const k = alpha * b.a;
      s.addColorStop(0, `rgba(${rgb},${k})`);
      s.addColorStop(0.62 - soft * 0.45, `rgba(${rgb},${k * 0.86})`);
      s.addColorStop(0.84 - soft * 0.2, `rgba(${rgb},${k * 0.3})`);
      s.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = s;
      g.fillRect(b.x + dx - r, b.y + dx - r, r * 2, r * 2);
    }
  };
  if (!dark) lay("104,132,172", 1.28, soft ? 0.36 - soft * 0.16 : 0.3, 1.5);
  // 밝은 하늘에서는 작은 눈이 푸르스름하게 보임
  lay(dark ? "226,230,246" : soft ? "255,255,255" : "168,192,224", 1, dark ? 0.9 : 1, 0);
  return c;
}

type Flake = { x: number; y: number; z: number; size: number; v: number; a: number; turn: number; spin: number; pace: number; seed: number; soft: number; shape: number; long: number };
type Arts = HTMLCanvasElement[][];

/** 눈송이들. land 는 바닥에 닿을 때마다 [가로 0~1, 쌓이는 양] */
export function flurry(w: number, h: number) {
  const make = (kind: 0 | 1 | 2 | 3): Flake => {
    const q = Math.random();
    const [size, v, a, soft] = [
      [1.7 + q * q * 2.4, 24 + q * 22, 0.6 + q * 0.4, 0],
      [3.4 + q * 2.6, 44 + q * 24, 0.9, 0],
      [6.5 + q * 3, 66 + q * 26, 0.8, 1],
      [13 + q * 6, 98 + q * 30, 0.6, 1],
    ][kind];
    return { x: Math.random() * (w + 80) - 40, y: Math.random() * (h + 160) - 100, z: [0.25, 0.5, 0.8, 1.15][kind], size, v, a, turn: Math.random() * 6.3, spin: (Math.random() - 0.5) * (kind === 3 ? 0.5 : 2.2), pace: 0.5 + Math.random() * 1.3, seed: Math.random() * 100, soft, shape: Math.floor(Math.random() * SHAPES), long: 0.72 + Math.random() * 0.28 };
  };
  const count = (n: number) => Math.round((n * w * h) / (390 * 770));
  // 멀리서부터 그려야 가까운 눈이 앞에 옴
  const all = ([[0, 290], [1, 46], [2, 5], [3, 1]] as const).flatMap(([k, n]) => Array.from({ length: Math.max(1, count(n)) }, () => make(k)));
  const lot = all.map(() => Math.random()); // 잔잔해질 때 쉬는 순서
  return (g: CanvasRenderingContext2D, dt: number, t: number, calm: number, arts: [Arts, number][], land: (at: number, add: number) => void) => {
    // 바람: 천천히 바뀌는 큰 흐름에 가끔 휙
    const wind = Math.sin(t * 0.21) * 15 + Math.sin(t * 0.53 + 1.3) * 9 + Math.max(0, Math.sin(t * 0.16 + 4)) ** 6 * 46;
    all.forEach((f, i) => {
      const swirl = Math.sin(f.y * 0.011 + t * 0.7 + f.seed * 0.08) * 13 + Math.sin(t * f.pace * 1.9 + f.seed) * 17;
      f.x += (wind + swirl) * f.z * 1.25 * dt;
      f.y += f.v * (1 + Math.sin(t * f.pace * 2.3 + f.seed * 2) * 0.17) * dt;
      f.turn += f.spin * dt;
      const edge = f.size + 8;
      if (f.y > h + edge) {
        land(f.x / w, Math.min(1.1, f.size * 0.045));
        if (lot[i] > calm) f.y = h + edge + 1; // 쉬는 눈
        else {
          // 살짝 큰 눈은 어쩌다 하나씩만
          f.y = -edge - Math.random() * 50 - (f.size > 12 ? 900 + Math.random() * 1400 : 0);
          f.x = Math.random() * (w + 80) - 40 - wind;
        }
      }
      if (f.y > h + edge) return;
      if (f.x > w + 45) f.x -= w + 90;
      else if (f.x < -45) f.x += w + 90;
      const s = f.size * 1.75; // 그림 둘레의 빈 곳만큼 크게
      g.save();
      g.translate(f.x, f.y);
      g.rotate(f.turn);
      g.scale(1, f.long * (0.84 + Math.sin(t * f.pace * 3 + f.seed) * 0.16));
      for (const [art, alpha] of arts) {
        if (alpha <= 0) continue;
        g.globalAlpha = f.a * alpha;
        g.drawImage(art[f.soft][f.shape], -s / 2, -s / 2, s, s);
      }
      g.restore();
    });
  };
}

export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current!;
    const g = el.getContext("2d")!;
    const dark = document.documentElement.hasAttribute("data-dark");
    const arts = snowArts(dark);
    let [w, h] = [0, 0];
    let air: CanvasGradient;
    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      [w, h] = [el.clientWidth, el.clientHeight];
      el.width = w * dpr;
      el.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      air = g.createLinearGradient(0, 0, 0, h);
      air.addColorStop(0, "rgba(96,124,168,.13)");
      air.addColorStop(0.55, "rgba(112,138,178,.085)");
      air.addColorStop(1, "rgba(128,152,190,.12)");
    };
    fit();
    addEventListener("resize", fit);

    const fall = flurry(w, h);
    const pile = new Float32Array(64);
    const grain = Array.from({ length: 150 }, () => [Math.random(), Math.random(), Math.random()]);
    let raf = 0;
    let last = 0;
    let t = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / 45) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      t += dt;
      const come = Math.min(1, t / 1.6);
      const calm = t < 16 ? 1 : Math.max(0.5, 1 - (t - 16) / 24);
      g.clearRect(0, 0, w, h);
      if (!dark) {
        g.globalAlpha = come * (0.55 + calm * 0.45);
        g.fillStyle = air;
        g.fillRect(0, 0, w, h);
      }
      fall(g, dt, t, calm, [[arts, come]], (at, add) => {
        const k = Math.floor(at * pile.length);
        if (t < 3 || k < 0 || k >= pile.length) return;
        for (const [d, a] of [[-2, 0.25], [-1, 0.65], [0, 1], [1, 0.65], [2, 0.25]]) if (pile[k + d] !== undefined) pile[k + d] = Math.min(10 + Math.sin(k * 0.7) * 2.5, pile[k + d] + add * a);
      });

      // 메뉴 위에 소복이
      if (pile.some((v) => v > 0.6)) {
        const step = w / (pile.length - 1);
        const y = (i: number) => h - (pile[Math.max(0, i - 1)] + pile[i] * 2 + pile[Math.min(pile.length - 1, i + 1)]) / 4;
        g.globalAlpha = 1;
        g.beginPath();
        g.moveTo(0, h);
        g.lineTo(0, y(0));
        for (let i = 1; i < pile.length; i++) g.quadraticCurveTo((i - 0.5) * step, (y(i - 1) + y(i)) / 2 - 0.5, i * step, y(i));
        g.lineTo(w, h);
        const c = g.createLinearGradient(0, h - 11, 0, h);
        c.addColorStop(0, "#ffffff");
        c.addColorStop(1, dark ? "#b9c5d8" : "#d3e0ef");
        g.shadowColor = "rgba(84,114,158,.6)";
        g.shadowBlur = 4;
        g.fillStyle = c;
        g.fill();
        g.shadowBlur = 0;
        g.fillStyle = "rgba(150,176,208,.55)";
        for (const [a, b, r] of grain) {
          const k = a * (pile.length - 1);
          const top = h - pile[Math.round(k)];
          if (h - top > 2) g.fillRect(a * w, top + 1.5 + b * (h - top), 0.6 + r, 0.6 + r);
        }
      }
    };
    const go = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (!document.hidden) raf = requestAnimationFrame(tick);
    };
    go();
    document.addEventListener("visibilitychange", go);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", fit);
      document.removeEventListener("visibilitychange", go);
    };
  }, []);
  return <canvas ref={ref} aria-hidden data-fx="snow" className="sky-fx" />;
}
