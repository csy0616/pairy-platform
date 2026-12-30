"use client";

// 학생증 발급: 빈 카드가 놓이고 -> 사진이 착 붙고 -> 펜이 이름을 쓰고 -> 도장이 쾅 -> 발급 완료
//   blank · full 은 같은 카드의 빈 것 / 다 채운 것. 다 채운 그림을 칸마다 잘라서 드러내므로 저장된 사진과 똑같음

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { vibrate } from "@/lib/device";
import type { CardSlots, SlotRect } from "@/lib/booth/pocha";
import { reducedMotion, sfx, sleep } from "@/lib/sfx";
import { Button } from "@/components/ui";

const pct = (v: number) => `${v * 100}%`;
const STEPS = ["card", "photo", "text0", "text1", "stamp", "hit", "done"] as const;
type Step = (typeof STEPS)[number];
const penTime = (text: string) => Math.min(1500, 420 + Array.from(text).length * 130);

export function CardIssue({
  blank,
  full,
  stamp,
  slots,
  texts,
  saved,
  onBinder,
  onPhoto,
}: {
  blank: string;
  full: string;
  stamp: string;
  slots: CardSlots;
  texts: [string, string];
  saved: boolean;
  onBinder: () => void;
  onPhoto: () => void;
}) {
  const [step, setStep] = useState<Step>("card");
  const [tilt, setTilt] = useState<[number, number]>([0, 0]);
  const skip = useRef(false);
  const at = STEPS.indexOf(step);
  const [first, second] = texts;

  useEffect(() => {
    let alive = true;
    const run = async () => {
      if (reducedMotion()) return setStep("done");
      const go = async (ms: number) => {
        await sleep(ms);
        return alive && !skip.current;
      };
      const pen = async (s: "text0" | "text1", text: string) => {
        if (!text) return true;
        setStep(s);
        sfx.pen(penTime(text) / 1000);
        return go(penTime(text) + 240);
      };
      if (!(await go(560))) return;
      sfx.snap();
      if (!(await go(380))) return;
      setStep("photo");
      if (!(await go(410))) return;
      sfx.snap();
      vibrate(25);
      if (!(await go(480))) return;
      if (!(await pen("text0", first)) || !(await pen("text1", second))) return;
      setStep("stamp");
      if (!(await go(375))) return;
      setStep("hit");
      sfx.stamp();
      vibrate(90);
      if (!(await go(900))) return;
      setStep("done");
      sfx.chime();
      vibrate([30, 60, 30]);
    };
    run();
    return () => {
      alive = false;
    };
  }, [first, second]);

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
    <div className="issue" role="dialog" aria-modal="true" aria-label="학생증 발급">
      {!done && (
        <button onClick={finish} className="absolute top-[calc(env(safe-area-inset-top)+14px)] right-4 z-10 min-h-11 px-3 text-[14px] text-[#fff]/80">
          건너뛰기
        </button>
      )}
      <p aria-live="polite" className="relative h-8 text-[22px] font-bold">
        {done ? "발급 완료!" : ""}
      </p>
      <div className="issue-desk" data-hit={step === "hit" || undefined} onPointerMove={move} onPointerLeave={() => setTilt([0, 0])}>
        <div className="issue-tilt" style={{ transform: `rotateX(${tilt[0]}deg) rotateY(${tilt[1]}deg)` }}>
          <div className="issue-card" style={{ aspectRatio: slots.aspect }}>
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
              texts.map((t, i) => {
                const mine = STEPS.indexOf(i ? "text1" : "text0");
                if (!t || at < mine) return null;
                const r = slots.texts[i];
                const len = { "--len": `${penTime(t)}ms`, ...clip(r) } as CSSProperties;
                return (
                  <div key={i} className="issue-layer" style={len}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={full} alt="" className="issue-layer issue-ink size-full" />
                    {at === mine && <Pen top={r.y + r.h * 0.72} />}
                  </div>
                );
              })}
            {at >= 4 && (
              <div className="issue-stamp" style={{ left: pct(slots.stamp.x), top: pct(slots.stamp.y), width: pct(slots.stamp.size) }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {at >= 5 && <img src={stamp} alt="" />}
                {!done && <span className="issue-handle" />}
              </div>
            )}
            {done && <span aria-hidden className="issue-layer issue-gloss" style={{ "--card": `url(${full})` } as CSSProperties} />}
          </div>
        </div>
      </div>
      <div className="relative flex h-28 w-full max-w-[360px] flex-col items-center gap-2 px-6">
        {done && (
          <>
            <Button className="animate-slide-up" onClick={onBinder} loading={!saved}>
              바인더에 쏙 넣기
            </Button>
            <button onClick={onPhoto} disabled={!saved} className="min-h-11 px-4 text-[14px] text-[#fff]/85 underline underline-offset-4 disabled:opacity-40">
              이미지로 저장 · 공유
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

function Pen({ top }: { top: number }) {
  return (
    <svg viewBox="0 0 170 150" aria-hidden className="issue-pen" style={{ top: pct(top) }}>
      <g transform="rotate(41)">
        <path d="M0 0l26-6.5v13z" fill="#e9c9a4" />
        <path d="M0 0l9-2.3v4.6z" fill="#231c22" />
        <rect x="26" y="-7.5" width="150" height="15" rx="2" fill="#f28fb8" />
        <rect x="26" y="-7.5" width="150" height="5" fill="#ffc4dc" />
        <rect x="26" y="3.5" width="150" height="4" fill="#cf5f90" />
        <rect x="160" y="-8" width="18" height="16" rx="2" fill="#dfe2ea" />
        <rect x="178" y="-7.5" width="20" height="15" rx="5" fill="#fff3f8" />
      </g>
    </svg>
  );
}
