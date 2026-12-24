"use client";

// 화면에 내리는 것: 바깥 날씨의 눈 · 비, 기념일의 하트 · 꽃종이. 홈 · 마이페이지 · 다이어리에만
//   처음에만 넉넉히 내리고 곧 잔잔해짐. 누르는 것은 막지 않음

import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useNavShown } from "@/components/BottomNav";
import { useOccasion, useSeason } from "@/lib/occasion-store";
import { OCCASIONS, isToday, type Fx as Kind } from "@/lib/occasions";
import { Beside } from "./Beside";
import { Snow } from "./Snow";
import { useWeather } from "@/lib/weather-store";

const WHERE = /^\/(home|my|binder\/diary)$/;

/** 넓은 화면의 양옆에는 급한 화면만 빼고 어디서나 */
const CALM = /^\/($|fall|alerts)/;
const WIDE = "(min-width: 900px)";
const useWide = () =>
  useSyncExternalStore(
    (f) => {
      const q = matchMedia(WIDE);
      q.addEventListener("change", f);
      return () => q.removeEventListener("change", f);
    },
    () => matchMedia(WIDE).matches,
    () => false,
  );

export function SkyFx() {
  const path = usePathname() ?? "";
  const nav = useNavShown(); // 꾸미는 동안에는 안 내림
  const season = useSeason();
  const wide = useWide();
  const inside = nav && WHERE.test(path);
  const beside = wide && !CALM.test(path);
  return season.sky && (inside || beside) ? <Falling inside={inside} beside={beside} /> : null;
}
function Falling({ inside, beside }: { inside: boolean; beside: boolean }) {
  const near = useOccasion();
  const sky = useWeather()?.w.sky;
  const id = isToday(near) ? near!.id : null;
  const kind: Kind | null = id ? OCCASIONS[id].fx : sky === "snow" ? "snow" : sky === "rain" || sky === "storm" ? "rain" : null;
  if (!kind) return null;
  return (
    <>
      {inside && <Fx key={kind} kind={kind} />}
      {beside &&
        (["left", "right"] as const).map((side) => (
          <div key={`${side}-${id}-${kind}`} className="beside" data-side={side}>
            <Beside side={side} id={id} kind={kind} />
            {kind !== "snow" && <Fall kind={kind} className="absolute inset-0 size-full" />}
          </div>
        ))}
    </>
  );
}

const Fx = ({ kind }: { kind: Kind }) => (kind === "snow" ? <Snow /> : <Fall kind={kind} />);

const [SIZE, HALF] = [64, 32];
const sprite = (draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const g = c.getContext("2d")!;
  g.translate(HALF, HALF);
  draw(g);
  return c;
};
const heartPath = (g: CanvasRenderingContext2D, k: number) => {
  g.beginPath();
  g.moveTo(0, 13 * k);
  g.bezierCurveTo(-24 * k, -3 * k, -13 * k, -20 * k, 0, -8 * k);
  g.bezierCurveTo(13 * k, -20 * k, 24 * k, -3 * k, 0, 13 * k);
};
function sprites(kind: Kind): HTMLCanvasElement[] {
  if (kind === "hearts" || kind === "candy")
    return (kind === "hearts" ? [["#ff9cc4", "#f0397f"], ["#ffd0e1", "#ff86b4"], ["#ff6f8f", "#c9143f"]] : [["#ffffff", "#8fdccf"], ["#fff6fa", "#ffb3cf"], ["#fdfbff", "#c5b2f5"]]).map(([a, b]) =>
      sprite((g) => {
        const r = g.createRadialGradient(-8, -10, 2, 0, 0, 30);
        r.addColorStop(0, a);
        r.addColorStop(1, b);
        g.fillStyle = r;
        heartPath(g, 1.35);
        g.fill();
        g.fillStyle = "rgba(255,255,255,.75)";
        g.beginPath();
        g.ellipse(-11, -10, 5, 3, -0.7, 0, 7);
        g.fill();
      }),
    );
  if (kind === "confetti")
    return ["#ff8fc0", "#ffd35c", "#a98bff", "#7fd9cb", "#ff7a86"].map((c, i) =>
      sprite((g) => {
        g.fillStyle = c;
        if (i % 2) g.fillRect(-9, -16, 18, 32);
        else {
          g.beginPath();
          g.arc(0, 0, 13, 0, 7);
          g.fill();
        }
        g.fillStyle = "rgba(255,255,255,.4)";
        g.fillRect(-9, -16, 5, 32);
      }),
    );
  // 꽃잎 · 낙엽
  return (kind === "petal" ? [["#ffe3ec", "#ffa9c4"], ["#fff3f7", "#ffc4d6"]] : [["#ffc46b", "#d9702a"], ["#ff9a6b", "#b8402a"], ["#ffe08a", "#d9a02a"]]).map(([a, b]) =>
    sprite((g) => {
      const l = g.createLinearGradient(0, -24, 0, 24);
      l.addColorStop(0, a);
      l.addColorStop(1, b);
      g.fillStyle = l;
      g.beginPath();
      g.moveTo(0, 24);
      g.bezierCurveTo(-22, 6, -12, -22, 0, -24);
      g.bezierCurveTo(12, -22, 22, 6, 0, 24);
      g.fill();
      g.strokeStyle = "rgba(255,255,255,.5)";
      g.beginPath();
      g.moveTo(0, 20);
      g.lineTo(0, -16);
      g.stroke();
    }),
  );
}

type Bit = { x: number; y: number; z: number; v: number; sway: number; spin: number; at: number; s: number };

function Fall({ kind, className = "sky-fx" }: { kind: Kind; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const g = el.getContext("2d")!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dark = document.documentElement.hasAttribute("data-dark");
    const art = kind === "rain" ? [] : sprites(kind);
    const rain = kind === "rain";
    let [w, h] = [0, 0];
    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      [w, h] = [el.clientWidth, el.clientHeight];
      el.width = w * dpr;
      el.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    addEventListener("resize", fit);
    const N = Math.round((rain ? 56 : 26) * Math.max(1, (w * h) / (430 * 770)));
    const bits: Bit[] = Array.from({ length: N }, (_, i) => {
      const z = 0.35 + Math.random() ** 1.6 * 0.65; // 가까울수록 크고 빠름
      return { x: Math.random() * w, y: -Math.random() * h * 1.1 - 20, z, v: rain ? 620 + z * 380 : 34 + z * 46, sway: Math.random() * 6.3, spin: (Math.random() - 0.5) * 2.4, at: Math.random() * 6.3, s: i % Math.max(1, art.length) };
    });
    let raf = 0;
    let last = 0;
    let t = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      if (last && dt < 1 / 40) return;
      last = now;
      t += dt;
      g.clearRect(0, 0, w, h);
      const many = N * (t < 14 ? 1 : Math.max(0.42, 1 - (t - 14) / 16)); // 한참 있으면 잔잔하게
      const gust = Math.sin(t * 0.35) * 14;
      bits.forEach((b, i) => {
        if (i > many && b.y < 0) return;
        b.y += b.v * dt;
        b.at += dt;
        if (rain) {
          b.x -= b.v * 0.1 * dt;
          const len = 13 + b.z * 17;
          const c = g.createLinearGradient(0, b.y - len, 0, b.y);
          c.addColorStop(0, "rgba(120,170,215,0)");
          c.addColorStop(1, dark ? `rgba(190,220,250,${0.55 * b.z})` : `rgba(92,146,200,${0.62 * b.z})`);
          g.strokeStyle = c;
          g.lineWidth = 0.8 + b.z * 0.9;
          g.beginPath();
          g.moveTo(b.x + len * 0.1, b.y - len);
          g.lineTo(b.x, b.y);
          g.stroke();
          if (b.y > h + 8) {
            b.y = -Math.random() * h * 0.5 - 10;
            b.x = Math.random() * (w + h * 0.1);
          }
          return;
        }
        const x = b.x + Math.sin(b.at * 1.3 + b.sway) * 24 * b.z + gust * b.z;
        const size = (kind === "confetti" ? 15 : 27) * (0.45 + b.z * 0.75);
        g.save();
        g.globalAlpha = Math.min(1, 0.35 + b.z * 0.7);
        g.translate(x, b.y);
        g.rotate(b.at * b.spin * 0.6);
        g.scale(Math.cos(b.at * (1.3 + b.spin)) * 0.75 + (Math.cos(b.at * (1.3 + b.spin)) < 0 ? -0.25 : 0.25), 1); // 팔랑
        g.drawImage(art[b.s], -size / 2, -size / 2, size, size);
        g.restore();
        if (b.y > h + size) {
          b.y = -20 - Math.random() * 60;
          b.x = Math.random() * w;
        }
      });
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
  }, [kind]);
  return <canvas ref={ref} aria-hidden data-fx={kind} className={className} />;
}
