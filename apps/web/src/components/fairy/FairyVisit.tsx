"use client";

// 키우는 페어리가 가끔 별가루를 뿌리며 날아와 한마디 하고 감. 건드리면 좋아함
//   화면을 막지 않음: 요정만 눌리고 나머지는 그대로 눌림

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { kstClock, kstDate } from "@/lib/date";
import { vibrate } from "@/lib/device";
import { isDone, plansOn, stageOf, wearOf } from "@/lib/fairy";
import { CALL, TICKLED, linesFor, mayVisit, noteSent, noteVisit, pickLine, readLog, usePace, willVisit } from "@/lib/fairy-visit";
import { CITIES, weatherLines, type Sky } from "@/lib/weather";
import { getWeather } from "@/lib/weather-store";
import { occasionNow } from "@/lib/occasion-store";
import { occasionLines, type Hat, type Near } from "@/lib/occasions";
import { useKeyring } from "@/lib/keyring-store";
import { reducedMotion } from "@/lib/sfx";
import { IconClose } from "@/components/icons";
import { hat } from "./party";
import { C, EYE, TOP, WEAR_AT, fairyPic, hatNow, pic, umbrella } from "./FairyRoom";

/** prop: 날씨 이야기를 할 때 들고 오는 것 */
type Visit = { n: number; stage: number; wear: string; say: string; prop: Sky | null; hat: Hat | null; near: Near | null };
const said: string[] = [];

export function FairyVisit() {
  const path = usePathname() ?? "/";
  const pace = usePace();
  const on = pace !== "off";
  const [visit, setVisit] = useState<Visit | null>(null);
  const here = useRef(path);

  useEffect(() => {
    here.current = path;
    if (!on) return;
    let gone = false;
    const come = async (must = false) => {
      const at = here.current;
      const busy = () => gone || document.hidden || !mayVisit(at) || !!document.querySelector('[role="dialog"], .letter, .meetfx, .visit') || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? "");
      const day = kstDate();
      if (busy() || (!must && !willVisit(readLog(), day, Date.now(), Math.random(), pace))) return;
      try {
        const [f, plans, checks, wx] = await Promise.all([api.getFairy(), api.listPlans(), api.listChecks(day, day), getWeather()]);
        if (busy()) return;
        const hello = readLog()?.day !== day;
        const left = plansOn(plans, checks, day).filter((p) => !isDone(checks, p.id, day));
        const hour = kstClock().hour;
        const near = occasionNow();
        const weather = wx ? weatherLines(wx.w, CITIES[wx.city][0], hour) : [];
        const say = pickLine(linesFor({ path: at, hour, weather, party: occasionLines(near), day, bud: stageOf(f.fed) === 0, candies: f.candies, left, hello }), said, Math.random());
        said.push(say);
        if (said.length > 8) said.shift();
        const n = Date.now();
        noteVisit(day, n);
        setVisit({ n, stage: stageOf(f.fed), wear: f.wear, say, prop: wx && weather.some((l) => say.includes(l)) ? propOf(say, wx.w.sky) : null, hat: hatNow(near, f.wear), near });
      } catch {
        /* 로그인 전이거나 끊김: 안 옴 */
      }
    };
    const enter = setTimeout(() => come(), 1400 + Math.random() * 1600);
    const stay = setInterval(() => come(), 75_000); // 한 화면에 오래 있어도 가끔
    const call = () => come(true);
    addEventListener(CALL, call);
    return () => {
      gone = true;
      clearTimeout(enter);
      clearInterval(stay);
      removeEventListener(CALL, call);
    };
  }, [path, on, pace]);

  if (!visit || !on || !mayVisit(path)) return null;
  return <Flight key={visit.n} visit={visit} onDone={() => setVisit(null)} />;
}

/** 비 이야기면 우산, 눈이면 눈송이, 맑으면 해 */
const propOf = (say: string, sky: Sky): Sky | null => (/비 |우산/.test(say) ? "rain" : /눈 온|눈 와/.test(say) ? "snow" : /맑음/.test(say) ? "sun" : sky === "storm" ? "rain" : null);
type Key = [t: number, x: number, y: number];
/** 시각이 적힌 점들을 부드럽게 이음 */
function along(ks: Key[], t: number): [number, number] {
  if (t <= ks[0][0]) return [ks[0][1], ks[0][2]];
  const i = ks.findIndex((k) => k[0] > t);
  if (i < 0) return [ks[ks.length - 1][1], ks[ks.length - 1][2]];
  const [a, b] = [ks[i - 1], ks[i]];
  const [p, q] = [ks[i - 2] ?? a, ks[i + 1] ?? b];
  const h = b[0] - a[0];
  const u = (t - a[0]) / h;
  const at = (k: 1 | 2) => {
    const m0 = ((b[k] - p[k]) / (b[0] - p[0] || 1)) * h;
    const m1 = ((q[k] - a[k]) / (q[0] - a[0] || 1)) * h;
    return (2 * u ** 3 - 3 * u * u + 1) * a[k] + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * b[k] + (u ** 3 - u * u) * m1;
  };
  return [at(1), at(2)];
}

type Dust = { x: number; y: number; vx: number; vy: number; born: number; life: number; size: number; color: number; star: boolean; spin: number };
const DUST = ["#ffc93d", "#ff8fbf", "#b79bff", "#ffe48a", "#7fd6ee"];
/** 네 갈래 별 하나 */
function glint(g: CanvasRenderingContext2D, r: number) {
  g.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    g.quadraticCurveTo(0, 0, Math.cos(a + Math.PI / 2) * r, Math.sin(a + Math.PI / 2) * r);
  }
  g.fill();
}

function Flight({ visit, onDone }: { visit: Visit; onDone: () => void }) {
  const { keyring } = useKeyring();
  const box = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLCanvasElement>(null);
  const body = useRef<HTMLButtonElement>(null);
  const face = useRef<HTMLCanvasElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [say, setSay] = useState(visit.say);
  const [talk, setTalk] = useState(false);
  const pokes = useRef(0);
  const sent = useRef(false); // 돌려보냄
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    const el = box.current!;
    const g = sky.current!.getContext("2d")!;
    const fg = face.current!.getContext("2d")!;
    const still = reducedMotion();
    const [w, h] = [el.clientWidth, el.clientHeight];
    const dpr = Math.min(2, devicePixelRatio || 1);
    sky.current!.width = w * dpr;
    sky.current!.height = h * dpr;
    g.scale(dpr, dpr);

    // 앉을 만한 물건이 보이면 그 위로, 아니면 위쪽 빈 곳으로
    const L = el.getBoundingClientRect().left;
    const seat = [...document.querySelectorAll<HTMLElement>("[data-perch]")].find((q) => {
      const r = q.getBoundingClientRect();
      return r.width > 0 && r.top > 70 && r.top < h * 0.62;
    });
    const r = seat?.getBoundingClientRect();
    const side = Math.random() < 0.5 ? -1 : 1; // 들어오는 쪽
    const hx = r ? Math.min(w - 74, r.right - L - 66) : w * (side < 0 ? 0.66 : 0.34);
    const hy = r ? Math.max(100, r.top - 14) : h * (0.3 + Math.random() * 0.12);
    const out = side < 0 ? w + 90 : -90;
    const into = side < 0 ? -90 : w + 90;
    const peek = !still && Math.random() < 0.35;
    const edge = side < 0 ? 12 : w - 12;
    const start: Key[] = peek
      ? [[0, into, h * 0.52], [0.45, edge, h * 0.5], [1.25, edge, h * 0.5], [1.55, into * 0.4 + edge * 0.6, h * 0.52], [2.2, w * 0.5, h * 0.62]]
      : [[0, into, h * 0.7], [0.65, w * (side < 0 ? 0.42 : 0.58), h * 0.56], [1.1, w * (side < 0 ? 0.8 : 0.2), h * 0.36], [1.5, w * 0.5, h * 0.2], [1.9, w * (side < 0 ? 0.24 : 0.76), h * 0.34]];
    const land = start[start.length - 1][0] + 0.75;
    let leave = land + 3.4 + visit.say.length * 0.07;
    const path = (): Key[] => [[leave, hx, hy], [leave + 0.35, hx - side * -14, hy + 26], [leave + 0.8, hx + (w * 0.5 - hx) * 0.6, hy - 70], [leave + 1.15, w * 0.5, hy - 10], [leave + 1.75, out, -60]];
    const inKeys: Key[] = still ? [[0, hx, hy], [land, hx, hy]] : [...start, [land, hx, hy]];

    const dust: Dust[] = [];
    const puff = (x: number, y: number, k: number, t: number) => {
      for (let i = 0; i < k; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = k > 6 ? 30 + Math.random() * 110 : Math.random() * 22;
        dust.push({ x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 34, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (k > 6 ? 30 : 0), born: t, life: 0.7 + Math.random() * 1.1, size: 1.7 + Math.random() ** 2.4 * 8, color: Math.floor(Math.random() * DUST.length), star: Math.random() < 0.55, spin: Math.random() * 3 });
      }
    };

    let raf = 0;
    let from = 0;
    let prev = 0;
    let [px, py] = [hx, hy];
    let lean = 0;
    let owed = 0;
    let fall = 0;
    const drops: { x: number; y: number; end: number; v: number; s: number }[] = [];
    let here = false;
    let bye = false;
    let hit = 0;
    let glad = -9;
    let landed = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      from ||= now;
      const t = (now - from) / 1000;
      const dt = Math.min(0.05, t - prev);
      prev = t;
      if (pokes.current !== hit) {
        hit = pokes.current;
        glad = t;
        leave = Math.max(leave, t + 2.2);
        puff(px, py, 38, t);
      }
      if (sent.current && t < leave) leave = t;
      const away = t > leave;
      const [x, y0] = still ? [hx, hy] : away ? along(path(), t) : along(inKeys, t);
      let y = y0;
      if (t >= land && !away && !still) y += Math.sin((t - land) * 2.6) * 5;
      if (t - glad < 0.8) y -= Math.abs(Math.sin((t - glad) * 8)) * 12;
      const vx = dt ? (x - px) / dt : 0;
      const speed = dt ? Math.hypot(x - px, y - py) / dt : 0;
      lean += (Math.max(-26, Math.min(26, vx * 0.055)) - lean) * Math.min(1, dt * 9);
      const tuck = peek && t > 0.3 && t < 1.3 ? -side * -18 : 0; // 옆에서 빼꼼
      [px, py] = [x, y];
      body.current!.style.transform = `translate(${x}px, ${y}px) rotate(${lean + tuck}deg)`;
      if (still) body.current!.style.opacity = String(Math.min(1, t / 0.4, Math.max(0, (leave + 0.5 - t) / 0.5)));

      // 요정
      const sheet = fairyPic(keyring, visit.near);
      if (sheet) {
        const s = visit.stage;
        const flap = Math.floor(t * (speed > 60 ? 13 : 6)) % 2;
        const f = t - glad < 1.1 || away ? 4 : t >= land && t < land + 0.9 ? 3 : t % 3.1 < 0.13 ? 2 : flap;
        const k = s === 1 && visit.prop !== "rain" ? 1.5 : 1;
        fg.imageSmoothingEnabled = false;
        fg.setTransform(1, 0, 0, 1, 0, 0);
        fg.clearRect(0, 0, C * 2, C * 2);
        fg.setTransform(2 * k, 0, 0, 2 * k, C * (1 - k), 2 * (C / 2 - EYE[s] * k - 0) + 8);
        fg.drawImage(sheet, f * C, s * C, C, C, 0, 0, C, C);
        const wear = wearOf(visit.wear);
        const wears = pic("wear");
        if (visit.hat) hat(fg, visit.hat, C / 2, TOP[s]);
        else if (wear && wears) fg.drawImage(wears, WEAR_AT[wear] * 40, 0, 40, 24, 8, wear === "glasses" ? EYE[s] - 10 : TOP[s] - 16, 40, 24);
      }

      if (sheet && visit.prop === "rain") {
        umbrella(fg, C / 2 + (visit.stage ? 7 : 0), TOP[visit.stage] - 14, visit.stage ? 30 : 18);
      }

      // 별가루: 빨리 날수록 많이
      if (!still && t < leave + 1.8) {
        owed += dt * (16 + Math.min(170, speed * 0.36));
        while (owed > 1) {
          owed--;
          puff(x, y + 8, 1, t);
        }
      }
      // 날씨: 빗방울 · 눈송이가 둘레에 내림
      if (!still && (visit.prop === "rain" || visit.prop === "snow") && t > land && t < leave) {
        const snow = visit.prop === "snow";
        fall += dt * (snow ? 26 : 40);
        while (fall > 1) {
          fall--;
          const wide = Math.random() * 190 - 95;
          drops.push({ x: x + wide, y: y - 86 - Math.random() * 20, end: snow || Math.abs(wide - 14) > 42 ? y + 92 : y - 40, v: snow ? 34 + Math.random() * 26 : 210 + Math.random() * 60, s: Math.random() * 6 });
        }
      }
      if (t >= land && !landed) {
        landed = 1;
        if (!still) puff(x, y, 34, t);
        if (seat && !still) {
          seat.dataset.poke = "";
          setTimeout(() => delete seat.dataset.poke, 650);
        }
      }
      g.clearRect(0, 0, w, h);
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += d.v * dt;
        if (d.y > d.end) {
          drops.splice(i, 1);
          continue;
        }
        g.globalAlpha = Math.min(1, (d.end - d.y) / 24) * 0.9;
        if (visit.prop === "snow") {
          const q = d.s > 4 ? 3 : 2;
          const sx = Math.round((d.x + Math.sin(t * 2 + d.s) * 7) / 2) * 2;
          g.fillStyle = "#9cc8ee";
          g.fillRect(sx - q, Math.round(d.y) - 1, q * 2, 2);
          g.fillRect(sx - 1, Math.round(d.y) - q, 2, q * 2);
        } else {
          g.fillStyle = "#6db4f2";
          g.fillRect(Math.round(d.x / 2) * 2, Math.round(d.y), 2, 9);
        }
      }
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        const k = (t - d.born) / d.life;
        if (k >= 1) {
          dust.splice(i, 1);
          continue;
        }
        d.vy += 46 * dt;
        d.vx *= 1 - dt * 1.6;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        g.globalAlpha = (1 - k) ** 0.6 * (0.55 + 0.45 * Math.sin(t * 17 + d.spin * 9));
        g.fillStyle = DUST[d.color];
        g.save();
        g.translate(d.x, d.y);
        const size = d.size * (k < 0.15 ? k / 0.15 : 1 - k * 0.5);
        if (d.star) {
          glint(g, size * 1.7);
          g.fillStyle = "#fff";
          glint(g, size * 0.7);
        } else {
          g.beginPath();
          g.arc(0, 0, size * 0.34, 0, 7);
          g.fill();
        }
        g.restore();
      }
      g.globalAlpha = 1;

      if (t >= land + 0.15 && !here) {
        here = true;
        const b = bubble.current!;
        const bw = b.offsetWidth;
        const bx = Math.max(14, Math.min(w - bw - 14, hx - bw / 2));
        b.style.left = `${bx}px`;
        b.style.top = `${hy - 62 - b.offsetHeight < 64 ? hy + 58 : hy - 62 - b.offsetHeight}px`;
        setTalk(true);
      }
      if (t >= leave - 0.2 && !bye) {
        bye = true;
        setTalk(false);
      } else if (bye && !sent.current && t < leave - 0.3) {
        bye = false; // 가려다 붙잡힘
        setTalk(true);
      }
      if (t > leave + (still ? 0.6 : 2.6)) done.current();
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (seat) delete seat.dataset.poke;
    };
  }, [visit, keyring]);

  // 말이 바뀌어 길어져도 화면 안에
  useEffect(() => {
    const b = bubble.current!;
    if (b.style.left) b.style.left = `${Math.min(parseFloat(b.style.left), box.current!.clientWidth - b.offsetWidth - 14)}px`;
  }, [say]);

  const poke = () => {
    if (!talk || sent.current) return;
    pokes.current++;
    vibrate(12);
    setSay(TICKLED[(visit.n + pokes.current) % TICKLED.length]);
  };
  const send = () => {
    if (sent.current) return;
    sent.current = true;
    setTalk(false);
    noteSent();
    vibrate(8);
  };
  return (
    <div ref={box} className="visit">
      <canvas ref={sky} aria-hidden />
      <button ref={body} tabIndex={-1} aria-label="페어리 쓰다듬기" onClick={poke} className="visit-fairy" style={{ transform: "translate(-200px, 0)" }}>
        <canvas ref={face} width={C * 2} height={C * 2} />
      </button>
      <div ref={bubble} className="fairy-say visit-say" data-on={talk || undefined}>
        <p role="status">
          {visit.prop === "sun" && say === visit.say && <i aria-hidden className="visit-sun" />}
          {say}
        </p>
        {/* 말풍선 아무 데나 누르면 돌려보냄 */}
        <button aria-label="페어리 돌려보내기" tabIndex={talk ? 0 : -1} onClick={send} className="visit-bye">
          <IconClose size={9} />
        </button>
      </div>
    </div>
  );
}
