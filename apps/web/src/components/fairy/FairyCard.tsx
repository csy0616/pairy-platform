"use client";

// 홈의 페어리: 방을 들여다보는 작은 창과 오늘 할 일

import Link from "next/link";
import { api } from "@/lib/api";
import { kstClock, kstDate } from "@/lib/date";
import { asleep, isDone, plansOn, sayOf } from "@/lib/fairy";
import { useLoad } from "@/lib/hooks";
import { FairyRoom } from "./FairyRoom";

export function FairyCard() {
  const today = kstDate();
  const { data } = useLoad(async () => {
    const [fairy, plans, checks] = await Promise.all([api.getFairy(), api.listPlans(), api.listChecks(today, today)]);
    return { fairy, plans, checks };
  }, [today]);
  if (!data) return <div aria-hidden className="mt-8 h-[128px]" />;
  const { fairy, plans, checks } = data;
  const list = plansOn(plans, checks, today);
  const done = list.filter((p) => isDone(checks, p.id, today)).length;
  const now = kstClock();
  return (
    <Link href="/fairy" className="mt-8 flex items-center gap-4 active:opacity-80">
      <span className="fairy-frame w-[44%] shrink-0">
        <FairyRoom fed={fairy.fed} room={fairy.room} wear={fairy.wear} sleeping={asleep(now.hour)} label={fairy.name} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] text-sub">{fairy.name}</span>
        <span className="mt-0.5 line-clamp-2 text-[18px] leading-[1.35] font-bold tracking-[-0.03em] break-keep">{sayOf(fairy, plans, checks, today, now)}</span>
        <span className="mt-2 flex items-center gap-2 text-[14px]">
          {list.length > 0 && (
            <span className="font-semibold">
              오늘 {done}/{list.length}
            </span>
          )}
          <span className="flex items-center gap-1 text-sub">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/fairy/candy.png" alt="별사탕" className="size-[21px] [image-rendering:pixelated]" /> {fairy.candies}
          </span>
        </span>
      </span>
    </Link>
  );
}
