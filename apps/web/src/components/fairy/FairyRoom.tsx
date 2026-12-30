"use client";

// 페어리 방: 176x132 도트 화면. 돌아다니고 · 먹고 · 쓰다듬으면 좋아하고 · 밤에는 자고 · 자랄 때는 빛나며 모습이 바뀜
//   바깥 날씨도 따라감: 방에서는 창밖에, 밖에서는 눈이 쌓이고 비 오면 우산을 씀
//   그림 원본 docs/props-3d/fairy_grow.py. 색은 고른 키링을 따라감

import { useEffect, useRef } from "react";
import { roomOf, stageOf, wearOf, type RoomId } from "@/lib/fairy";
import { useOccasion } from "@/lib/occasion-store";
import { OCCASIONS, isToday, suitOf, type Hat, type Near } from "@/lib/occasions";
import type { Sky } from "@/lib/weather";
import { useWeather } from "@/lib/weather-store";
import { useKeyring } from "@/lib/keyring-store";
import { reducedMotion } from "@/lib/sfx";
import { cx } from "@/components/ui";
import { decor, hat } from "./party";

const [W, H] = [176, 132];
/** 요정 그림 한 칸 */
export const C = 56;
/** 단계마다 머리 꼭대기와 눈의 높이 (장식 자리) */
export const TOP = [12, 33, 29, 25, 23];
export const EYE = [32, 42, 39, 35, 33];
export const WEAR_AT = { ribbon: 0, crown: 1, beret: 2, glasses: 3 } as const;
/** 자리로 내려온 다음부터 잰 시간 (초) */
const EAT = 2.3;
const PET = 1.3;
const GROW = 3.1;

/** 기념일 모자: 당일에는 꼭, 며칠 전부터는 쓴 게 없을 때 */
export const hatNow = (near: Near | null, wear: string): Hat | null => (near && (isToday(near) || !wearOf(wear)) ? OCCASIONS[near.id].hat : null);

/** 키링마다 다른 아이. 기념일에는 옷을 갈아입음 */
export const fairyPic = (keyring: string, near: Near | null) => {
  const suit = suitOf(near);
  return (suit && pic(`${keyring}-${suit}`)) || pic(keyring);
};

export type FairyAct = { kind: "eat" | "pet" | "grow"; n: number };
const pics = new Map<string, HTMLImageElement>();
export const pic = (n: string) => {
  let i = pics.get(n);
  if (!i) {
    i = new Image();
    i.src = `/fairy/${n}.png`;
    pics.set(n, i);
  }
  return i.complete && i.naturalWidth ? i : null;
};
/** 도트 우산. (x, y) 는 꼭지, pole 은 손잡이 길이 */
export function umbrella(g: CanvasRenderingContext2D, x: number, y: number, pole = 27) {
  const [R, T] = [19, 14];
  const px = (color: string, a: number, b: number, w = 1, h = 1) => {
    g.fillStyle = color;
    g.fillRect(x + a, y + b, w, h);
  };
  px("#5a1f4a", 0, 0, 1, 3);
  px("#8a4a2c", 0, T, 1, pole - T);
  px("#8a4a2c", 1, pole, 2, 1);
  px("#8a4a2c", 3, pole - 2, 1, 2);
  for (let i = -R; i <= R; i++) {
    const top = 2 + Math.round((T - 3) * (1 - Math.sqrt(Math.max(0, 1 - (i / (R + 0.6)) ** 2))));
    const rib = Math.abs(i) % 13;
    const end = T + (rib > 3 && rib < 10 ? -1 : 1); // 물결진 밑단
    if (top >= end) continue;
    const side = Math.abs(i) > 6.5 ? (i < 0 ? 0 : 2) : 1; // 세 폭
    px(["#ff9cc4", "#fff3f8", "#f5659f"][side], i, top, 1, end - top);
    px("#5a1f4a", i, top);
    px("#5a1f4a", i, end);
    if (Math.abs(i) === R) px("#5a1f4a", i, top, 1, end - top + 1);
  }
  px("#ffe0ee", -13, 7, 1, 3);
  px("#ffe0ee", -12, 6, 1, 2);
}

/** 내 방 창문의 유리 네 칸 [x, y, w, h] */
const PANES = [[23, 17, 23, 21], [49, 17, 23, 21], [23, 41, 23, 23], [49, 41, 23, 23]];
const inPane = (x: number, y: number) => PANES.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
/** 날씨를 입힌 배경과, 비 · 눈이 보이는 자리 */
const scenes = new Map<string, { back: HTMLCanvasElement; open: Uint8Array }>();
function sceneOf(room: RoomId, sky: Sky | null) {
  const src = pic(room);
  if (!src) return null;
  const key = `${room}-${sky}`;
  const had = scenes.get(key);
  if (had) return had;
  const back = document.createElement("canvas");
  back.width = W;
  back.height = H;
  const g = back.getContext("2d")!;
  g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, W, H);
  const d = im.data;
  const open = new Uint8Array(W * H);
  const dim = sky === "rain" || sky === "storm" ? [0.68, 0.74, 0.84] : sky === "snow" ? [0.86, 0.9, 0.97] : sky === "cloud" || sky === "fog" ? [0.88, 0.9, 0.94] : null;
  for (let i = 0; i < W * H; i++) {
    const [x, y] = [i % W, Math.floor(i / W)];
    const [r, gr, b] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
    const out = room !== "room" || (inPane(x, y) && b > 200); // 커튼 뒤는 빼고
    open[i] = out ? 1 : 0;
    if (!out || !dim) continue;
    const ground = room === "meadow" ? gr > r + 18 && gr > b + 8 : room === "night" && y > 91 && b < 130;
    // 눈 오는 날은 땅에 쌓임
    const lay = sky === "snow" && ground ? 0.78 - ((x + y) % 2) * 0.1 : 0;
    [r, gr, b].forEach((c, k) => (d[i * 4 + k] = c * dim[k] * (1 - lay) + [236, 243, 255][k] * (room === "night" ? 0.72 : 1) * lay));
  }
  g.putImageData(im, 0, 0);
  if (sky === "snow" && room === "room") {
    // 창틀에 소복이
    g.fillStyle = "#ffffff";
    for (const [x, w] of [[23, 23], [49, 23]]) for (let i = 0; i < w; i++) if (open[62 * W + x + i]) g.fillRect(x + i, 61 - Math.round(Math.sin((i / w) * Math.PI) * 2), 1, 3 + Math.round(Math.sin((i / w) * Math.PI) * 2));
  }
  const made = { back, open };
  scenes.set(key, made);
  return made;
}

const HEART = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
const ZED = ["1111", "0010", "0100", "1111"];

export function FairyRoom({ fed, room, wear, sleeping = false, act, onPet, label, className }: { fed: number; room: string; wear: string; sleeping?: boolean; act?: FairyAct; onPet?: () => void; label: string; className?: string }) {
  const { keyring } = useKeyring();
  const sky = useWeather()?.w.sky ?? null;
  const near = useOccasion();
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ fed, room, wear, sleeping, keyring, sky, near });
  const job = useRef<{ kind: FairyAct["kind"]; at: number; from: number } | null>(null);
  const seen = useRef(act?.n ?? 0);

  useEffect(() => {
    // 자라는 장면은 앞 단계에서 시작
    if (act && act.n !== seen.current) {
      seen.current = act.n;
      job.current = { kind: act.kind, at: performance.now() / 1000, from: Math.max(0, stageOf(fed) - 1) };
    }
    live.current = { fed, room, wear, sleeping, keyring, sky, near };
  }, [fed, room, wear, sleeping, keyring, sky, near, act]);

  useEffect(() => {
    const el = ref.current;
    const g = el?.getContext("2d");
    if (!el || !g) return;
    const still = reducedMotion();
    const tint = document.createElement("canvas"); // 자랄 때 요정만 하얗게 물들이려고 따로 그림
    tint.width = tint.height = C;
    const cg = tint.getContext("2d")!;
    let raf = 0;
    let shown = false;
    let last = 0;
    let x = W / 2;
    let goal = W / 2;
    let rest = 1.5;
    const art = (rows: string[], px: number, py: number, color: string) => {
      g.fillStyle = color;
      rows.forEach((r, j) => [...r].forEach((q, i) => q === "1" && g.fillRect(Math.round(px) + i, Math.round(py) + j, 1, 1)));
    };
    const spark = (px: number, py: number, color: string, big = false) => {
      g.fillStyle = color;
      g.fillRect(px, py, 1, 1);
      if (big) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillRect(px + a, py + b, 1, 1);
    };

    /** 비 · 눈 · 안개. layer 0 은 요정 뒤, 1 은 앞. 우산 밑으로는 안 들어감 */
    const weather = (t: number, open: Uint8Array, sky: Sky | null, layer: 0 | 1, roof?: [x: number, y: number]) => {
      if (!sky || sky === "sun" || sky === "cloud") return;
      const dot = (px: number, py: number, h = 1) => {
        for (let k = 0; k < h; k++) {
          const y = py + k;
          if (px < 0 || px >= W || y < 0 || y >= H || !open[y * W + px]) continue;
          if (roof && Math.abs(px - roof[0]) < 20 && y > roof[1]) continue;
          g.fillRect(px, y, 1, 1);
        }
      };
      const at = still ? 1.7 : t;
      if (sky === "fog") {
        g.fillStyle = "rgba(255,255,255,.3)";
        for (let i = 0; i < 4; i++) {
          const y = 18 + i * 27 + layer * 12;
          for (let k = 0; k < 7; k++) for (let px = 0; px < W; px++) if (Math.sin(px * 0.045 + at * (0.25 + i * 0.07) + i * 2) + Math.sin(px * 0.11 + i) * 0.35 > -0.5 + Math.abs(k - 3) * 0.33) dot(px, y + k);
        }
        return;
      }
      const snow = sky === "snow";
      const tight = open[0] === 0; // 창문 안
      const n = (snow ? 84 : 90) * (tight ? 2.4 : 1);
      g.fillStyle = snow ? "#ffffff" : layer ? "#cfe8ff" : "#a9cff2";
      for (let i = layer; i < n; i += 2) {
        const r = Math.sin(i * 127.1) * 43758.5;
        const q = r - Math.floor(r);
        const y = Math.floor(((at * (snow ? 13 + q * 11 : 130 + q * 50) + q * 997 + i * 31) % (H + 10)) - 8);
        const x = (i * 61.7 + q * 90 + (snow ? Math.sin(at * 1.3 + i) * 5 : -y * 0.12 + W)) % W;
        dot(Math.floor(x), y, snow ? 1 : 5);
        if (snow && q > 0.45) {
          dot(Math.floor(x) + 1, y);
          dot(Math.floor(x), y + 1);
          dot(Math.floor(x) + 1, y + 1);
        }
      }
      if (!snow && layer && !still)
        for (let i = 0; i < 9; i++) {
          // 바닥에 튀는 물방울
          const k = (at * 2.6 + i * 0.29) % 1;
          const x = (i * 83 + Math.floor(at * 2.6 + i * 0.29) * 37) % W;
          const y = 104 + ((i * 13) % 24);
          dot(x - Math.round(k * 3), y - Math.round(Math.sin(k * 3.1) * 3));
          dot(x + Math.round(k * 3), y - Math.round(Math.sin(k * 3.1) * 3));
        }
      if (sky === "storm" && !still && !layer) {
        // 가끔 은은하게 번쩍
        const k = (at % 9) / 0.5;
        if (k < 1) {
          g.fillStyle = `rgba(255,252,225,${0.4 * (1 - k)})`;
          for (let y = 0; y < 90; y++) for (let px = 0; px < W; px++) if (open[y * W + px]) g.fillRect(px, y, 1, 1);
        }
      }
    };

    const paint = (t: number, dt: number) => {
      const v = live.current;
      const place = roomOf(v.room);
      const scene = sceneOf(place, v.sky);
      const wet = v.sky === "rain" || v.sky === "storm";
      const outside = place !== "room";
      const sheet = fairyPic(v.keyring, v.near);
      g.globalAlpha = 1;
      if (scene) {
        g.drawImage(scene.back, 0, 0);
        weather(t, scene.open, v.sky, 0);
      }
      if (v.near) decor(g, OCCASIONS[v.near.id].decor, 149, 118, still ? 0 : t);
      if (wet && !outside) umbrella(g, v.near ? 26 : 151, 88); // 말리는 중
      if (!sheet) return;
      let j = job.current;
      const len = j ? { eat: EAT, pet: PET, grow: GROW }[j.kind] : 0;
      if (j && t - j.at > len) j = job.current = null;
      const p = j ? t - j.at : 0;
      let stage = stageOf(v.fed);
      const nap = v.sleeping && !j;

      // 걷기: 쉬다가 가까운 곳으로 천천히
      const roams = stage > 0 && !j && !nap;
      if (roams && !still) {
        if (Math.abs(goal - x) < 1) {
          rest -= dt;
          if (rest < 0) {
            goal = 46 + Math.random() * (W - 92);
            rest = 1.2 + Math.random() * 3.4;
          }
        } else x += Math.sign(goal - x) * Math.min(Math.abs(goal - x), dt * 13);
      } else if (stage === 0 || nap || j?.kind === "grow") x += (W / 2 - x) * Math.min(1, dt * 3);

      // 표정과 높이
      const flap = Math.floor(t * (Math.abs(goal - x) > 1 ? 6 : 3)) % 2;
      let f = t % 3.9 < 0.14 ? 2 : flap;
      const fly = [0, 2, 4, 9, 13][stage];
      let up = nap ? 0 : fly + Math.round(Math.sin(t * 2.1) * (stage ? 1.6 : 0));
      if (nap) f = 5;
      if (j?.kind === "pet") {
        f = 4;
        up += Math.round(Math.abs(Math.sin(p * 9)) * 5);
      }
      if (j?.kind === "eat") {
        f = p < 0.55 ? 3 : p < 1.35 ? (Math.floor(p * 9) % 2 ? 3 : 0) : 4;
        if (p > 1.35) up += Math.round(Math.abs(Math.sin((p - 1.35) * 8)) * 4);
      }
      let white = 0;
      if (j?.kind === "grow") {
        // 하얗게 빛나며 앞뒤 모습이 점점 빠르게 갈마듦
        const k = Math.min(1, p / 2.1);
        const swap = Math.floor((k * k * 15) % 2) === 1;
        if (p < 2.1) stage = swap ? stage : j.from;
        white = p < 2.1 ? Math.min(1, p / 0.5) : Math.max(0, 1 - (p - 2.1) / 0.5);
        f = p < 2.1 ? 0 : 4;
      }
      const [fx, fy] = [Math.round(x - C / 2), 122 - C - up];

      // 그림자
      g.globalAlpha = 0.24;
      g.fillStyle = "#32143c";
      const sw = Math.max(7, [9, 8, 9, 10, 11][stage] - up * 0.22);
      g.beginPath();
      g.ellipse(Math.round(x), 120, sw, 2.2, 0, 0, 7);
      g.fill();
      g.globalAlpha = 1;

      if (j?.kind === "grow" && p < 2.6) {
        // 뒤에서 퍼지는 빛줄기
        g.save();
        g.translate(Math.round(x), fy + 34);
        g.rotate(Math.round(t * 6) / 10);
        g.fillStyle = "rgba(255,250,214,.5)";
        for (let i = 0; i < 8; i++) {
          g.rotate(Math.PI / 4);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(-7, -110);
          g.lineTo(7, -110);
          g.fill();
        }
        g.restore();
      }
      cg.globalCompositeOperation = "source-over";
      cg.clearRect(0, 0, C, C);
      cg.drawImage(sheet, f * C, stage * C, C, C, 0, 0, C, C);
      if (white) {
        cg.globalCompositeOperation = "source-atop";
        cg.fillStyle = `rgba(255,255,250,${white})`;
        cg.fillRect(0, 0, C, C);
      }
      g.drawImage(tint, fx, fy);
      const w = wearOf(v.wear);
      const wears = pic("wear");
      const party = hatNow(v.near, v.wear);
      if (party && stage > 0 && !(white > 0.2)) hat(g, party, fx + C / 2, fy + TOP[stage]);
      else if (w && wears && !(white > 0.2)) g.drawImage(wears, WEAR_AT[w] * 40, 0, 40, 24, fx + 8, fy + (w === "glasses" ? EYE[stage] - 10 : TOP[stage] - 16), 40, 24);

      const shade = wet && outside && !(j?.kind === "grow");
      if (shade) umbrella(g, fx + C / 2 + 7, fy + TOP[stage] - 15, stage ? 30 : 18);
      if (scene && outside) weather(t, scene.open, v.sky, 1, shade ? [fx + C / 2 + 7, fy + TOP[stage] - 12] : undefined);

      // 별사탕이 톡 떨어져 입으로
      const candy = pic("candy");
      if (j?.kind === "eat" && p < 0.55 && candy) {
        const k = p / 0.55;
        g.drawImage(candy, Math.round(x) - 7, Math.round(-12 + (fy + EYE[stage] + 2) * k * k));
      }
      const glad = j?.kind === "pet" ? p / PET : j?.kind === "eat" && p > 1.35 ? (p - 1.35) / (EAT - 1.35) : -1;
      if (glad >= 0)
        for (let i = 0; i < 4; i++) {
          const k = glad * 1.3 - i * 0.16;
          if (k > 0 && k < 1) art(HEART, x - 3 + [-24, 20, -13, 13][i] + Math.sin(k * 6 + i) * 2, fy + 30 - k * 26, k > 0.75 ? "#ffc2da" : "#ff4f92");
        }
      if (j?.kind === "grow" && p > 2.1)
        for (let i = 0; i < 18; i++) {
          const k = (p - 2.1) / (GROW - 2.1);
          const a = (i / 18) * Math.PI * 2;
          spark(Math.round(x + Math.cos(a) * (12 + k * (44 + (i % 3) * 12))), Math.round(fy + 34 + Math.sin(a) * (10 + k * 40) + k * k * 14), ["#fff6c8", "#ff8fb8", "#bfeaff"][i % 3], k < 0.6);
        }
      if (nap && !still)
        for (let i = 0; i < 3; i++) {
          const k = (t * 0.32 + i / 3) % 1;
          g.globalAlpha = 1 - k;
          art(ZED, x + 12 + k * 12 + Math.sin(k * 7) * 2, fy + EYE[stage] - 6 - k * 24, "#ffffff");
        }
      g.globalAlpha = 1;

      // 방마다 떠다니는 것
      if (!still) {
        const kind = roomOf(v.room);
        for (let i = 0; i < 7; i++) {
          const k = (t * (0.05 + (i % 3) * 0.016) + i * 0.37) % 1;
          if (kind === "meadow") spark(Math.round((i * 47 + k * 60) % W), Math.round(20 + k * 104), ["#ffb0ca", "#ffffff"][i % 2]);
          else if (kind === "night") {
            const on = Math.sin(t * 2 + i * 1.9) > 0.1;
            if (on) spark(Math.round((i * 53 + Math.sin(t * 0.5 + i) * 12 + W) % W), Math.round(66 + ((i * 17) % 46) + Math.cos(t * 0.7 + i) * 5), "#fff7a0", i % 3 === 0);
          } else if (Math.sin(t * 1.7 + i * 2.3) > 0.4) spark((i * 61 + 13) % W, 10 + ((i * 29) % 62), "#ffffff", kind === "clouds");
        }
      }
      if (nap && roomOf(v.room) !== "night") {
        g.fillStyle = "rgba(34,26,92,.42)";
        g.fillRect(0, 0, W, H);
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const t = now / 1000;
      if (t - last < 1 / 24) return; // 도트다운 끊김
      paint(t, last ? Math.min(0.1, t - last) : 0);
      last = t;
    };
    const go = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (shown && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const eye = new IntersectionObserver(([e]) => {
      shown = e.isIntersecting;
      go();
    });
    eye.observe(el);
    document.addEventListener("visibilitychange", go);
    return () => {
      cancelAnimationFrame(raf);
      eye.disconnect();
      document.removeEventListener("visibilitychange", go);
    };
  }, []);

  const canvas = <canvas ref={ref} width={W} height={H} role={onPet ? undefined : "img"} aria-label={onPet ? undefined : label} className="block w-full [image-rendering:pixelated]" />;
  return onPet ? (
    <button aria-label={`${label}, 쓰다듬기`} onClick={onPet} className={cx("block w-full touch-manipulation", className)}>
      {canvas}
    </button>
  ) : (
    <span className={cx("block", className)}>{canvas}</span>
  );
}
