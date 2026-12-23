"use client";

// 편지로 받기: 주소 쓴 앞면이 도착하고 -> 뒤집히고 -> 실링을 누르면 덮개가 열리고 -> 편지지가 올라옴
//   봉투 색은 지금 테마, 실링 색은 마이 > 편지로 받기에서 고름

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { vibrate } from "@/lib/device";
import { kstDate } from "@/lib/date";
import { loadDecoFonts } from "@/lib/booth/deco";
import { sealOf, type EnvelopeId } from "@/lib/letter";
import { useLetterPrefs } from "@/lib/letter-store";
import { useActiveTheme } from "@/lib/theme-store";
import { reducedMotion, sfx } from "@/lib/sfx";
import { Avatar, Button } from "@/components/ui";

type Who = { id: string; name: string };
type Step = "front" | "back" | "open" | "read";
const PARTS = ["front", "inside", "pocket", "flap", "flapin"] as const;

export function Letter({ from, to, title, text, note, action, onDone, children }: { from: Who; to: string; /** 필기체 한 줄 (영어) */ title: string; text: string; /** 보낸 사람이 자기 소개에 쓴 말 */ note?: string | null; action: string; onDone: () => void; children: ReactNode }) {
  const theme = useActiveTheme();
  const { seal } = useLetterPrefs();
  const [env] = useState<EnvelopeId>(() => (document.documentElement.dataset.dark ? "dark" : theme));
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<Step>("front");
  const box = useRef<HTMLDivElement>(null);
  const src = (p: string) => `/letter/${env}/${p}.webp`;
  const sealSrc = `/letter/seal-${sealOf(seal, env)}.webp`;
  const at = { front: 0, back: 1, open: 2, read: 3 }[step];

  // 그림을 다 받은 뒤에 시작. 못 받으면 1.5초 뒤 그냥 진행
  useEffect(() => {
    let alive = true;
    loadDecoFonts();
    const all = [...PARTS.map((p) => `/letter/${env}/${p}.webp`), sealSrc].map((u) => {
      const i = new Image();
      i.src = u;
      return i.decode().catch(() => {});
    });
    Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, 1500))]).then(() => alive && setReady(true));
    box.current?.focus();
    return () => {
      alive = false;
    };
  }, [env, sealSrc]);

  useEffect(() => {
    if (!ready) return;
    vibrate(20);
    const t = setTimeout(
      () => {
        setStep("back");
      },
      reducedMotion() ? 900 : 1750,
    );
    return () => clearTimeout(t);
  }, [ready]);

  useEffect(() => {
    if (step !== "open") return;
    const t = setTimeout(
      () => {
        setStep("read");
      },
      reducedMotion() ? 0 : 620,
    );
    return () => clearTimeout(t);
  }, [step]);

  const open = () => {
    if (step !== "back") return;
    vibrate([40, 50, 20]);
    sfx.page();
    setStep("open");
  };

  return createPortal(
    <div ref={box} tabIndex={-1} className="letter" data-env={env} data-step={step} data-ready={ready || undefined} role="dialog" aria-modal="true" aria-label={text} onKeyDown={(e) => e.key === "Escape" && onDone()}>
      {step !== "read" && (
        <button onClick={onDone} className="absolute top-[calc(env(safe-area-inset-top)+10px)] right-3 z-10 min-h-11 px-3 text-[14px] opacity-70">
          바로 보기
        </button>
      )}
      <div className="letter-stage">
        <div className="letter-side letter-front" aria-hidden={at > 0}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src("front")} alt="" />
          <span className="letter-from">{from.name}</span>
          <span className="letter-to">{to}에게</span>
          <span className="letter-stamp">
            <Avatar name={from.name} id={from.id} size={74} />
          </span>
          <Postmark />
        </div>
        <div className="letter-side letter-back" aria-hidden={at < 1}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src("inside")} alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src("flapin")} alt="" className="letter-flapin" />
          <div className="letter-slot">
            <div className="letter-paper">
              <p className="flex justify-between font-type text-[3.3cqw]">
                <span>{kstDate().replaceAll("-", ".")}</span>
                <span>to. {to}</span>
              </p>
              <p aria-hidden className="letter-title">
                {title}
              </p>
              <p aria-live="polite" className="letter-text">
                {step === "read" && text}
              </p>
              {note && <p className="letter-note">{note}</p>}
              <div className="letter-gift">{children}</div>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src("pocket")} alt="" className="letter-pocket" />
          <span className="letter-flap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src("flap")} alt="" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={sealSrc} alt="" className="letter-seal" />
          </span>
          {step === "back" && <button onClick={open} aria-label="실링을 눌러 편지 열기" className="absolute inset-0 z-[5]" />}
        </div>
      </div>
      <div className="letter-foot">
        {step === "back" && <p className="letter-hint">실링을 눌러 열어 보세요</p>}
        {step === "read" && <Button onClick={onDone}>{action}</Button>}
      </div>
    </div>,
    document.body,
  );
}

/** 오늘 날짜 소인 */
function Postmark() {
  const [, m, d] = kstDate().split("-");
  return (
    <svg viewBox="0 0 150 64" aria-hidden className="letter-mark" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="118" cy="32" r="28" />
      <circle cx="118" cy="32" r="19" strokeWidth="1.1" />
      {[14, 26, 38, 50].map((y) => (
        <path key={y} d={`M2 ${y}q8-6 16 0t16 0 16 0 16 0 16 0`} />
      ))}
      <text x="118" y="37" textAnchor="middle" fill="currentColor" stroke="none" fontSize="13" fontFamily="Pairy Type">
        {Number(m)}.{Number(d)}
      </text>
    </svg>
  );
}
