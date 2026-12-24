"use client";

// 홈의 기념일: 며칠 남았는지, 당일에는 선물이 하루에 한 번 저절로 열림

import { useCallback, useEffect, useState } from "react";
import { IconClose } from "@/components/icons";
import { Gift } from "@/components/fx/Gift";
import { firstGift, setGiftDone, useGiftDone, useOccasion } from "@/lib/occasion-store";
import { OCCASIONS, helloOf, isToday } from "@/lib/occasions";

export function OccasionCard({ name, urgent }: { name: string; /** 긴급 알림이 있으면 저절로 열지 않음 */ urgent: boolean }) {
  const near = useOccasion();
  const [open, setOpen] = useState(false);
  const today = isToday(near);
  const id = near?.id;
  const done = useGiftDone(id);
  useEffect(() => {
    if (!today || !id || urgent || done) return;
    // 다른 장면(맞대기 · 편지 · 페어리)이 나오고 있으면 끝날 때까지 기다림
    const t = setInterval(() => {
      if (document.hidden || document.querySelector('[role="dialog"], .letter, .meetfx, .visit')) return;
      clearInterval(t);
      if (firstGift(id)) setOpen(true);
    }, 1700);
    return () => clearInterval(t);
  }, [today, id, urgent, done]);
  /** 확인했거나 그만 본다고 하면 오늘은 끝 */
  const close = useCallback(
    (finish: boolean) => {
      setOpen(false);
      if (finish && id) setGiftDone(id);
    },
    [id],
  );
  if (!near || (done && !open)) return null;
  const o = OCCASIONS[near.id];
  return (
    <div className="relative">
      <button onClick={() => setOpen(true)} className="occ" data-kind={o.gift}>
        <span aria-hidden className="occ-gift">
          {/* eslint-disable @next/next/no-img-element */}
          <img src={`/gift/${o.gift}-box.webp`} alt="" />
          <img src={`/gift/${o.gift}-lid.webp`} alt="" />
          {/* eslint-enable @next/next/no-img-element */}
        </span>
        <span className="min-w-0 flex-1">
          <span aria-hidden className="occ-title">
            {o.title}
          </span>
          <span className="mt-1 block text-[17px] leading-tight font-bold tracking-[-0.03em] break-keep">{today ? helloOf(near) : `${o.name}까지 ${near.left}일`}</span>
          <span className="mt-1 block text-[13px] opacity-75">{today ? "선물이 왔어요. 카드도 보내 보세요" : "미리 카드 써 보기"}</span>
        </span>
      </button>
      <button aria-label="오늘은 그만 보기" onClick={() => setGiftDone(near.id)} className="absolute top-0 right-0 flex size-11 items-center justify-center" style={{ color: "#6b5560" }}>
        <IconClose size={13} />
      </button>
      {open && <Gift near={near} from={name} onDone={close} />}
    </div>
  );
}
