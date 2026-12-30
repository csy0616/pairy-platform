"use client";

// 기념일 선물: 상자를 누르면 뚜껑이 날아가고 카드가 올라옴. 카드에 글을 써서 친구에게 보낼 수 있음
//   상자 그림 원본 docs/props-3d/gift.py

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button, useToast } from "@/components/ui";
import { IconClose } from "@/components/icons";
import { vibrate } from "@/lib/device";
import { CARD_MAX, giftCard } from "@/lib/gift-card";
import { isNativeApp } from "@/lib/native";
import { OCCASIONS, helloOf, isToday, type Near } from "@/lib/occasions";
import { reducedMotion, sfx } from "@/lib/sfx";
import { downloadBlob, shareFileInApp } from "@/lib/share";

const POP: Record<string, string[]> = { xmas: ["#ea3350", "#ffd35c", "#ffffff", "#48ac79"], love: ["#ff4f92", "#ffb3d0", "#ffffff"], white: ["#7fd9cb", "#ffffff", "#ffb3cf"], party: ["#a98bff", "#ffd35c", "#ff8fc0", "#7fd9cb"], moon: ["#ffd35c", "#f25f7a", "#6f9cf0", "#ffffff"] };

export function Gift({ near, from, onDone }: { near: Near; from: string; /** finish = 열어 봤거나 오늘은 그만 보기로 함 */ onDone: (finish: boolean) => void }) {
  const o = OCCASIONS[near.id];
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string>(o.card);
  const [busy, setBusy] = useState(false);
  const card = useRef<HTMLCanvasElement>(null);
  const air = useRef<HTMLCanvasElement>(null);
  const today = isToday(near);

  const leave = useCallback(() => onDone(open), [onDone, open]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && leave();
    addEventListener("keydown", esc);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", esc);
      document.body.style.overflow = overflow;
    };
  }, [leave]);
  useEffect(() => {
    // 글을 고치면 카드도 바로 바뀜
    const t = setTimeout(() => card.current && giftCard(card.current, near.id, text, from).catch(() => {}), 60);
    return () => clearTimeout(t);
  }, [near.id, text, from]);

  // 상자에서 터져 나오는 꽃종이
  useEffect(() => {
    if (!open || reducedMotion()) return;
    const el = air.current!;
    const g = el.getContext("2d")!;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [el.clientWidth, el.clientHeight];
    el.width = w * dpr;
    el.height = h * dpr;
    g.scale(dpr, dpr);
    const list = Array.from({ length: 120 }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const v = 380 + Math.random() * 620;
      return { x: w / 2 + (Math.random() - 0.5) * 90, y: h * 0.56, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: POP[o.gift][i % POP[o.gift].length], s: 4 + Math.random() * 7, r: Math.random() * 6, k: 2 + Math.random() * 8, round: i % 3 === 0 };
    });
    let raf = 0;
    let last = 0;
    let t = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.04, last ? (now - last) / 1000 : 0);
      last = now;
      t += dt;
      g.clearRect(0, 0, w, h);
      g.globalAlpha = Math.max(0, Math.min(1, (4.2 - t) / 1.2));
      for (const p of list) {
        p.vx *= 1 - dt * 1.7;
        p.vy = Math.min(150, p.vy * (1 - dt * 1.5) + 620 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.r + t * p.k * 0.4);
        g.scale(Math.cos(t * p.k) || 0.1, 1);
        g.fillStyle = p.c;
        g.shadowColor = "rgba(40,16,28,.25)";
        g.shadowBlur = 2;
        if (p.round) {
          g.beginPath();
          g.arc(0, 0, p.s * 0.6, 0, 7);
          g.fill();
        } else g.fillRect(-p.s / 2, -p.s * 0.8, p.s, p.s * 1.6);
        g.restore();
      }
      if (t < 4.2) raf = requestAnimationFrame(tick);
      else g.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, o.gift]);

  const unwrap = () => {
    if (open) return;
    setOpen(true);
    vibrate([14, 60, 30]);
    sfx.page();
  };
  const send = async (how: "share" | "save") => {
    const c = card.current;
    if (!c || busy) return;
    setBusy(true);
    try {
      await giftCard(c, near.id, text, from);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!blob) return toast("카드를 만들지 못했어요");
      const name = `pairy-${near.id}.png`;
      const file = new File([blob], name, { type: "image/png" });
      if (how === "share" && isNativeApp()) await shareFileInApp(blob, name).catch(() => {});
      else if (how === "share" && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
      else {
        downloadBlob(blob, name);
        toast("카드 이미지를 저장했어요");
      }
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div role="dialog" aria-modal aria-label={`${o.name} 선물`} className="gift" data-open={open || undefined} data-kind={o.gift}>
      <button aria-label="닫기" onClick={leave} className="absolute top-[calc(env(safe-area-inset-top)+10px)] right-3 z-10 flex size-11 items-center justify-center">
        <IconClose size={19.5} />
      </button>
      <h2 className="gift-title">{o.title}</h2>
      <p className="gift-hello">{today ? helloOf(near) : `${o.name}까지 ${near.left}일`}</p>
      <div className="gift-stage">
        <canvas ref={card} role="img" aria-label={text} className="gift-card" />
        <button aria-label="선물 열기" onClick={unwrap} disabled={open} className="gift-box">
          {/* eslint-disable @next/next/no-img-element */}
          <img src={`/gift/${o.gift}-box.webp`} alt="" draggable={false} />
          <img src={`/gift/${o.gift}-lid.webp`} alt="" draggable={false} className="gift-lid" />
          {/* eslint-enable @next/next/no-img-element */}
        </button>
      </div>
      {open ? (
        <div className="gift-tools">
          <textarea aria-label="카드에 쓸 말" rows={2} maxLength={CARD_MAX} value={text} onChange={(e) => setText(e.target.value.split("\n").slice(0, 3).join("\n"))} className="w-full resize-none rounded-[6px] bg-white/85 px-3.5 py-2.5 text-center text-[16px] leading-snug text-[#2a1f26] outline-none focus-visible:ring-2 focus-visible:ring-(--t-accent)" />
          <div className="mt-2.5 flex gap-2.5">
            <Button variant="white" className="flex-1" onClick={() => send("save")} disabled={busy}>
              이미지로 저장
            </Button>
            <Button className="flex-1" onClick={() => send("share")} loading={busy}>
              친구에게 보내기
            </Button>
          </div>
          <button onClick={leave} className="mx-auto mt-1.5 block min-h-11 px-3 text-[14px] font-semibold underline underline-offset-4">
            확인했어요
          </button>
        </div>
      ) : (
        <>
          <p className="gift-tap">상자를 눌러 열어 보세요</p>
          <button onClick={() => onDone(true)} className="mt-3 min-h-11 px-3 text-[14px] underline underline-offset-4 opacity-75">
            오늘은 그만 보기
          </button>
        </>
      )}
      <canvas ref={air} aria-hidden className="pointer-events-none absolute inset-0 z-[5] size-full" />
    </div>,
    document.body,
  );
}
