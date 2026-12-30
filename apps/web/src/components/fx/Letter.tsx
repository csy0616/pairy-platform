"use client";

// 편지로 받기: 초대장처럼 주소를 쓴 앞면이 도착하고 -> 뒤집히고 -> 실링을 누르면 덮개가 열리고 -> 편지지가 올라옴
//   명함이면 이어서: 편지지에 꽂힌 카드를 뽑아 들고 -> 뒤집어 정보를 보여 주고 -> 바인더 포켓에 꽂음
//   봉투와 우표는 지금 테마, 실링 색은 마이페이지 > 편지로 받기에서 고름. 우표 원본 docs/props-3d/poststamp.py

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { vibrate } from "@/lib/device";
import { kstDate } from "@/lib/date";
import { loadDecoFonts } from "@/lib/booth/deco";
import { sealOf, type EnvelopeId } from "@/lib/letter";
import { useLetterPrefs } from "@/lib/letter-store";
import { useActiveTheme } from "@/lib/theme-store";
import { reducedMotion, sfx } from "@/lib/sfx";
import { BINDER_COVERS, useBinderCover } from "@/lib/binder";
import type { Card } from "@/lib/types";
import { PochaBody, PochaFront } from "@/components/PochaCard";
import { Button } from "@/components/ui";
import "@fontsource/gowun-batang/400.css";
import "@fontsource/zen-kurenaido/400.css";

type Who = { id: string; name: string };
type Step = "front" | "back" | "open" | "read" | "card" | "keep";
const PARTS = ["front", "inside", "pocket", "flap", "flapin"] as const;

export function Letter({ from, to, title, text, note, action, onDone, card, keep, children }: { from: Who; to: string; /** 필기체 한 줄 (영어) */ title: string; text: string; /** 보낸 사람이 자기 소개에 쓴 말 */ note?: string | null; action: string; onDone: () => void; /** 편지에 꽂힌 명함. 있으면 꺼내서 뒤집어 보여 줌 */ card?: Card; /** 명함이 어디에 보관되는지 한 줄 */ keep?: string; children?: ReactNode }) {
  const theme = useActiveTheme();
  const { seal } = useLetterPrefs();
  const [env] = useState<EnvelopeId>(() => (document.documentElement.dataset.dark ? "dark" : theme));
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<Step>("front");
  const box = useRef<HTMLDivElement>(null);
  const gift = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const [turned, setTurned] = useState(false);
  const [cover] = useBinderCover();
  const src = (p: string) => `/letter/${env}/${p}.webp`;
  const sealSrc = `/letter/seal-${sealOf(seal, env)}.webp`;
  const at = { front: 0, back: 1, open: 2, read: 3, card: 4, keep: 5 }[step];

  // 그림을 다 받은 뒤에 시작. 못 받으면 1.5초 뒤 그냥 진행
  useEffect(() => {
    let alive = true;
    loadDecoFonts();
    const all = [...[...PARTS, "stamp"].map((p) => `/letter/${env}/${p}.webp`), sealSrc].map((u) => {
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

  // 편지를 잠깐 읽고 나면 카드를 뽑아 듦
  useEffect(() => {
    if (step !== "read" || !card) return;
    const t = setTimeout(() => setStep("card"), 2100);
    return () => clearTimeout(t);
  }, [step, card]);
  useLayoutEffect(() => {
    if (step !== "card") return;
    const [a, el] = [gift.current?.getBoundingClientRect(), hand.current];
    if (!a || !el || reducedMotion()) {
      const t = setTimeout(() => setTurned(true), 0);
      return () => clearTimeout(t);
    }
    const b = el.getBoundingClientRect();
    const k = a.width / b.width;
    const [dx, dy] = [a.left + a.width / 2 - b.left - b.width / 2, a.top + a.height / 2 - b.top - b.height / 2];
    vibrate(14);
    // 꽂힌 자리에서 위로 쏙 빠진 다음, 손에 들고 앞으로
    el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${k}) rotate(-3deg)`, easing: "cubic-bezier(.5,0,.4,1)" },
        { transform: `translate(${dx}px, ${dy - a.height * 0.62}px) scale(${k * 1.04}) rotate(-1deg)`, offset: 0.42, easing: "cubic-bezier(.3,0,.15,1)" },
        { transform: "none" },
      ],
      { duration: 1250, fill: "backwards" },
    );
    const t = setTimeout(() => {
      setTurned(true);
      sfx.page();
    }, 1700);
    return () => clearTimeout(t);
  }, [step]);

  /** 바인더 포켓에 꽂고 끝 */
  const store = async () => {
    const el = hand.current;
    if (!el || reducedMotion()) return onDone();
    setStep("keep");
    setTurned(false);
    const r = el.getBoundingClientRect();
    const home = box.current!.getBoundingClientRect();
    const slot = box.current!.querySelector<HTMLElement>(".letter-binder i")!;
    const k = (slot.offsetWidth * 0.94) / r.width;
    const bottom = home.bottom - r.top - r.height / 2; // 화면 바닥까지
    await el
      .animate(
        [
          { transform: "none", easing: "cubic-bezier(.4,0,.3,1)" },
          { transform: `translateY(${bottom - 290 - (r.height * k) / 2}px) scale(${k}) rotate(2deg)`, offset: 0.58, easing: "cubic-bezier(.5,0,.75,.6)" },
          { transform: `translateY(${bottom - 218 + (r.height * k) / 2}px) scale(${k})` },
        ],
        { duration: 1050, fill: "forwards" },
      )
      .finished.catch(() => {});
    sfx.snap();
    vibrate([24, 30, 12]);
    setTimeout(onDone, 620);
  };

  const open = () => {
    if (step !== "back") return;
    vibrate([40, 50, 20]);
    sfx.page();
    setStep("open");
  };

  return createPortal(
    <div ref={box} tabIndex={-1} className="letter" data-env={env} data-step={step} data-ready={ready || undefined} role="dialog" aria-modal="true" aria-label={text} onKeyDown={(e) => e.key === "Escape" && onDone()}>
      {at < 3 && (
        <button onClick={onDone} className="absolute top-[calc(env(safe-area-inset-top)+10px)] right-3 z-10 min-h-11 px-3 text-[14px] opacity-70">
          바로 보기
        </button>
      )}
      <div className="letter-stage">
        <div className="letter-side letter-front" aria-hidden={at > 0}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src("front")} alt="" />
          <span className="letter-from">
            <i>From</i>
            {from.name}
          </span>
          <span className="letter-to">
            <i>To.</i>
            <b>{to}</b>
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src("stamp")} alt="" className="letter-stamp" />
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
                {at >= 3 && text}
              </p>
              {note && <p className="letter-note">{note}</p>}
              {card ? (
                <div className="letter-gift letter-clip">
                  <div ref={gift} className="letter-tucked" data-out={at > 3 || undefined}>
                    <PochaFront card={card} edge={card.card_theme} />
                  </div>
                </div>
              ) : (
                <div className="letter-gift">{children}</div>
              )}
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
      {card && at >= 4 && (
        <>
          <span aria-hidden className="letter-binder" data-in={at === 5 || undefined} style={{ "--cover": BINDER_COVERS[cover].swatch, "--page": cover === "mono" ? "#17181a" : undefined } as CSSProperties}>
            <i />
          </span>
          <div ref={hand} className="letter-hand">
            <PochaBody card={card} edge={card.card_theme} back={turned} label={`${card.nickname} 명함, 눌러서 뒤집기`} onClick={() => setTurned((v) => !v)} />
          </div>
          <span aria-hidden className="letter-binder letter-film" data-in={at === 5 || undefined}>
            <i />
          </span>
        </>
      )}
      <div className="letter-foot">
        {step === "back" && <p className="letter-hint">실링을 눌러 열어 보세요</p>}
        {step === "read" && !card && <Button onClick={onDone}>{action}</Button>}
        {step === "card" && (
          <>
            {keep && <p className="letter-hint">{keep}</p>}
            <Button onClick={store}>{action}</Button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
/** 우체국 기계가 찍은 소인: 둥근 날짜 도장과 우표를 가로지르는 물결. 잉크가 번지고 군데군데 덜 묻음 */
function Postmark() {
  const [y, m, d] = kstDate().split("-");
  return (
    <svg viewBox="0 0 330 124" aria-hidden className="letter-mark" fill="none" stroke="currentColor">
      <defs>
        <filter id="post-ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.9" result="rough" />
          <feTurbulence type="fractalNoise" baseFrequency="0.055 0.09" numOctaves="3" seed="11" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4.6 3.25" result="patch" />
          <feComposite in="rough" in2="patch" operator="in" result="ink" />
          <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.7" result="grain" />
          <feComposite in="ink" in2="grain" operator="in" />
        </filter>
        <path id="post-top" d="M19 62a43 43 0 0 1 86 0" />
        <path id="post-low" d="M13.5 62a48.500 48.500 0 0 0 97 0" />
      </defs>
      <g filter="url(#post-ink)">
        <circle cx="62" cy="62" r="57" strokeWidth="2.6" />
        <circle cx="62" cy="62" r="36" strokeWidth="1.5" />
        <g fill="currentColor" stroke="none" fontFamily="var(--font-sans)" fontWeight="700" textAnchor="middle">
          <text fontSize="12.500" letterSpacing="2.2">
            <textPath href="#post-top" startOffset="50%">
              PAIRY POST
            </textPath>
          </text>
          <text fontSize="10" letterSpacing="1.8">
            <textPath href="#post-low" startOffset="50%">
              WITH LOVE
            </textPath>
          </text>
          <text x="62" y="51" fontSize="12.500" letterSpacing="1.4">
            {MONTHS[Number(m) - 1]}
          </text>
          <text x="62" y="71" fontSize="21" fontWeight="800">
            {Number(d)}
          </text>
          <text x="62" y="84" fontSize="11" letterSpacing="1.2">
            {y}
          </text>
        </g>
        {[24, 40, 56, 72, 88].map((top, i) => (
          <path key={top} strokeWidth="3" d={`M${124 + (i % 2) * 3} ${top + 6}${"q12.500-13 25 0t25 0".repeat(4)}`} />
        ))}
      </g>
    </svg>
  );
}
