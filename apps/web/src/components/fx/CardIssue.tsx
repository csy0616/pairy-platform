"use client";

// 학생증 발급: 빈 카드가 책상 위로 미끄러져 오고 -> 사진이 내려앉고 -> 펜이 칸마다 쓰고 -> 나무 도장이 인주를 묻혀 와서 쾅 -> 카드를 들어 보임
//   blank · full 은 같은 카드의 빈 것 / 다 채운 것. 다 채운 그림을 칸마다 잘라서 드러내므로 저장된 사진과 똑같음
//   도장 · 인주 · 펜은 책상과 같은 각도(24도)에서 뽑은 3D 그림 (docs/props-3d/issue.py). 자리는 카드에서 재서 화면 위에 얹음

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { vibrate } from "@/lib/device";
import type { CardSlots, SlotRect } from "@/lib/booth/pocha";
import { inked } from "@/lib/ink-art";
import { reducedMotion, sfx, sleep } from "@/lib/sfx";
import { Button } from "@/components/ui";

const pct = (v: number) => `${v * 100}%`;
type Step = "card" | "photo" | "write" | "ink" | "stamp" | "done";
const ORDER: Step[] = ["card", "photo", "write", "ink", "stamp", "done"];
const SAY: Record<Step, string> = { card: "", photo: "사진을 붙이고", write: "이름을 쓰고", ink: "인주를 묻혀서", stamp: "꾹", done: "발급됐어요" };
/** 글자 수만큼 걸리되, 칸을 다 채워도 전체가 5초를 넘지 않게 */
function penTimes(texts: string[]) {
  const t = texts.map((s) => 240 + Array.from(s).length * 95);
  const k = Math.min(1, 5000 / t.reduce((a, b) => a + b + PEN_GAP, 0));
  return t.map((v) => Math.round(v * k));
}
const PEN_GAP = 190; // 펜을 들어 다음 칸으로 옮기는 시간
const PEN_TIP = [0.1, 0.8654]; // 펜 그림에서 촉의 자리
/** 도장 그림 한 칸에서 고무판이 차지하는 폭 */
const RUBBER = 1.86 / 5.4;

type At = { x: number; y: number };
/** 바닥에서 h 만큼 뜬 물건: 화면에서는 위로 올라가고 조금 커지고, 그림자는 오른쪽 아래로 멀어짐 */
const lifted = ({ x, y }: At, h: number) => ({ transform: `translate(${x}px, ${y - h * 0.62}px) scale(${1 + h / 1100})` });
const shade = ({ x, y }: At, h: number) => ({ transform: `translate(${x + 3 + h * 0.46}px, ${y + 3 + h * 0.3}px) scale(${1 + h / 700})`, opacity: Math.max(0.16, 0.5 - h / 520) });

export function CardIssue({
  blank,
  full,
  stamp,
  slots,
  saved,
  onBinder,
  onPhoto,
}: {
  blank: string;
  full: string;
  stamp: string;
  slots: CardSlots;
  saved: boolean;
  onBinder: () => void;
  onPhoto: () => void;
}) {
  const [step, setStep] = useState<Step>("card");
  const [tilt, setTilt] = useState<[number, number]>([0, 0]);
  const [line, setLine] = useState(-1); // 지금 쓰는 칸
  const [mark, setMark] = useState<string | null>(null); // 찍힌 자국
  const [hit, setHit] = useState(false);
  const skip = useRef(false);
  const card = useRef<HTMLDivElement>(null);
  const pen = useRef<HTMLSpanElement>(null);
  const tool = useRef<HTMLSpanElement>(null);
  const pad = useRef<HTMLSpanElement>(null);
  const at = ORDER.indexOf(step);
  const times = useMemo(() => penTimes(slots.texts.map((t) => t.text)), [slots]);

  useEffect(() => {
    let alive = true;
    inked(stamp).then((s) => alive && setMark(s), () => alive && setMark(stamp));
    return () => {
      alive = false;
    };
  }, [stamp]);

  useEffect(() => {
    let alive = true;
    const on = () => alive && !skip.current;
    const go = async (ms: number) => (await sleep(ms), on());
    /** 카드의 한 점(0~1)이 화면에서 어디인지. 카드가 누워 있어서 네모의 위아래 폭이 다름 */
    const spot = (u: number, v: number): At => {
      const r = card.current!.getBoundingClientRect();
      const home = card.current!.closest(".issue")!.getBoundingClientRect();
      const narrow = 0.94 + v * 0.06;
      return { x: r.left - home.left + r.width * (0.5 + (u - 0.5) * narrow), y: r.top - home.top + r.height * v };
    };
    /** 물건과 그림자를 같이 옮김 */
    const slide = (el: RefObject<HTMLSpanElement | null>, path: [At, number, number?][], ms: number, easing = "ease-in-out") => {
      const [body, ...shadows] = [...(el.current?.children ?? [])].reverse() as HTMLElement[];
      const opt = { duration: ms, easing, fill: "forwards" as const };
      const offset = (o?: number) => (o === undefined ? {} : { offset: o });
      shadows.forEach((s) => s.animate(path.map(([p, h, o]) => ({ ...shade(p, h), ...offset(o) })), opt));
      return body.animate(path.map(([p, h, o]) => ({ ...lifted(p, h), ...offset(o) })), opt).finished.catch(() => {});
    };
    /** 도장의 기운 정도 (그림 여덟 장) */
    const lean = (...f: [number, number][]) => f.forEach(([i, ms]) => setTimeout(() => alive && tool.current?.style.setProperty("--f", String(i)), ms));

    const run = async () => {
      const calm = reducedMotion();
      if (!(await go(calm ? 300 : 1000))) return;
      setStep("photo");
      if (!(await go(calm ? 200 : 620))) return;
      vibrate(18);
      if (!(await go(420))) return;
      setStep("write");
      if (calm) {
        for (let i = 0; i <= times.length; i++) {
          setLine(i);
          if (!(await go(260))) return;
        }
        setStep("stamp");
        setHit(true);
        if (await go(900)) setStep("done");
        return;
      }

      // ---------- 펜 ----------
      const w = card.current!.offsetWidth;
      pen.current!.style.width = `${w * 0.62}px`;
      const size = w * 0.62;
      const tip = (p: At): At => ({ x: p.x - size * PEN_TIP[0], y: p.y - size * PEN_TIP[1] });
      let from = tip(spot(1.5, 0.9));
      for (let i = 0; i < times.length; i++) {
        const { x, y, w: tw, h: th } = slots.texts[i].rect;
        const start = tip(spot(x, y + th * 0.6));
        await slide(pen, [[from, i ? 6 : 120], [{ x: (from.x + start.x) / 2, y: (from.y + start.y) / 2 }, i ? 26 : 60], [start, 2]], i ? PEN_GAP : 420);
        if (!on()) return;
        setLine(i);
        // 글자마다 오르내리며 나아감
        const n = Math.max(4, Array.from(slots.texts[i].text).length * 4);
        const path = Array.from({ length: n + 1 }, (_, k): [At, number] => [tip(spot(x + (tw * k) / n, y + th * (0.56 + (k % 2 ? 0.26 : -0.2) * (0.6 + ((k * 37) % 10) / 16)))), k % 4 === 3 ? 5 : 1]);
        sfx.scribble(times[i] / 1000);
        await slide(pen, path, times[i], "linear");
        if (!on()) return;
        from = path[n][0];
      }
      setLine(times.length);
      slide(pen, [[from, 4], [tip(spot(1.7, 0.4)), 190]], 520, "cubic-bezier(.5,0,.9,.6)");

      // ---------- 도장: 인주 -> 카드 ----------
      setStep("ink");
      const s = (slots.stamp.size * w) / RUBBER;
      tool.current!.style.width = `${s}px`;
      tool.current!.style.setProperty("--w", `${s}px`);
      const mid = (p: At): At => ({ x: p.x - s / 2, y: p.y - s / 2 });
      const pw = s * 0.98;
      pad.current!.style.width = `${pw}px`;
      const tin = spot(0.8, 1.42);
      const padAt = (p: At): At => ({ x: p.x - pw / 2, y: p.y - (pw * 4.4) / 5.4 / 2 });
      const off = { x: tin.x + w * 0.7, y: tin.y + 10 };
      await slide(pad, [[padAt(off), 0], [padAt(tin), 0]], 460, "cubic-bezier(.15,.8,.3,1)");
      if (!on()) return;
      const dip = { x: tin.x, y: tin.y - s * 0.045 };
      lean([0, 0], [1, 300], [2, 390], [3, 450]);
      await slide(tool, [[mid({ x: dip.x + w * 0.5, y: dip.y - 40 }), 200], [mid({ x: dip.x + 26, y: dip.y }), 74, 0.72], [mid(dip), 0]], 560, "cubic-bezier(.4,0,.5,1)");
      if (!on()) return;
      vibrate(14);
      lean([5, 60], [4, 170], [3, 280]);
      if (!(await go(340))) return;
      lean([2, 60], [1, 160], [2, 420], [3, 520]);
      const target = spot(slots.stamp.x, slots.stamp.y);
      await slide(tool, [[mid(dip), 0], [mid({ x: (dip.x * 2 + target.x) / 3, y: (dip.y * 2 + target.y) / 3 }), 96, 0.35], [mid({ x: target.x + 5, y: target.y }), 104, 0.8], [mid(target), 88]], 660);
      if (!(await go(130))) return;
      setStep("stamp");
      await slide(tool, [[mid(target), 88], [mid(target), 0]], 120, "cubic-bezier(.7,0,1,.7)");
      if (!on()) return;
      setHit(true);
      sfx.stamp();
      vibrate([70, 40, 24]);
      lean([4, 90], [5, 230], [3, 370], [6, 520], [7, 640]);
      if (!(await go(500))) return;
      await slide(tool, [[mid(target), 0], [mid({ x: target.x + 8, y: target.y }), 42, 0.3], [mid({ x: target.x + w * 1.1, y: target.y - 60 }), 240]], 620, "cubic-bezier(.45,0,.8,.7)");
      slide(pad, [[padAt(tin), 0], [padAt(off), 0]], 420, "ease-in");
      if (!(await go(520))) return;
      setStep("done");
      sfx.snap();
      vibrate([20, 50, 20]);
    };
    run();
    return () => {
      alive = false;
    };
  }, [times, slots]);

  const finish = () => {
    skip.current = true;
    setStep("done");
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (step !== "done") return;
    const r = e.currentTarget.getBoundingClientRect();
    setTilt([((e.clientY - r.top) / r.height - 0.5) * -14, ((e.clientX - r.left) / r.width - 0.5) * 16]);
  };

  const p = slots.photo;
  const clip = (r: SlotRect) => ({ "--t": pct(r.y), "--l": pct(r.x), "--b": pct(1 - r.y - r.h), "--r": pct(1 - r.x - r.w) });
  const done = step === "done";
  return createPortal(
    <div className="issue" data-done={done || undefined} role="dialog" aria-modal="true" aria-label="학생증 발급">
      <span aria-hidden className="issue-light" />
      {!done && (
        <button onClick={finish} className="absolute top-[calc(env(safe-area-inset-top)+14px)] right-4 z-20 min-h-11 px-3 text-[14px] text-[#fff]/85">
          건너뛰기
        </button>
      )}
      <p aria-live="polite" className="relative h-8 text-[21px] font-bold [text-shadow:0_1px_6px_rgb(30_14_8/0.6)]">
        <span key={step} className="issue-say inline-block">
          {SAY[step]}
        </span>
      </p>
      <div className="issue-desk" data-hit={hit || undefined} onPointerMove={move} onPointerLeave={() => setTilt([0, 0])}>
        <div className="issue-tilt" style={done ? { transform: `rotateX(${tilt[0]}deg) rotateY(${tilt[1]}deg) scale(1.03)` } : undefined}>
          <div ref={card} className="issue-card" style={{ aspectRatio: slots.aspect }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={done ? full : blank} alt={done ? "발급된 학생증 카드" : ""} />
            {at >= 1 && !done && (
              <div
                className="issue-photo"
                style={{
                  left: pct(p.x),
                  top: pct(p.y),
                  width: pct(p.w),
                  height: pct(p.h),
                  backgroundImage: `url(${full})`,
                  backgroundSize: `${100 / p.w}% ${100 / p.h}%`,
                  backgroundPosition: `${(p.x / (1 - p.w)) * 100}% ${(p.y / (1 - p.h)) * 100}%`,
                }}
              />
            )}
            {!done &&
              slots.texts.map(({ rect: r }, i) => {
                if (line < i) return null;
                const len = { "--len": `${times[i]}ms`, ...clip(r) } as CSSProperties;
                return (
                  <div key={i} className="issue-layer" style={len}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={full} alt="" className="issue-layer issue-ink size-full" />
                  </div>
                );
              })}
            {hit && mark && !(done && slots.sealed) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mark} alt="" className="issue-mark" data-fade={done || undefined} style={{ left: pct(slots.stamp.x), top: pct(slots.stamp.y), width: pct(slots.stamp.size) }} />
            )}
            {done && <span aria-hidden className="issue-layer issue-gloss" style={{ "--card": `url(${full})` } as CSSProperties} />}
          </div>
        </div>
      </div>
      {!done && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          <span ref={pad} className="issue-thing" data-of="pad">
            <i className="issue-far" />
            <i />
          </span>
          <span ref={pen} className="issue-thing" data-of="pen">
            <i className="issue-far" />
            <i />
          </span>
          <span ref={tool} className="issue-thing" data-of="stamp">
            <i className="issue-far" />
            <i />
          </span>
        </div>
      )}
      <div className="relative flex h-28 w-full max-w-[360px] flex-col items-center gap-2 px-6">
        {done && (
          <>
            <Button className="animate-slide-up" onClick={onBinder} loading={!saved}>
              바인더에 넣기
            </Button>
            <button onClick={onPhoto} disabled={!saved} className="min-h-11 px-4 text-[14px] text-[#fff]/90 underline underline-offset-4 disabled:opacity-40">
              이미지로 저장하고 공유하기
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
