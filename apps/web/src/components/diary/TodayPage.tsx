"use client";

// 홈의 오늘 다이어리: 실제로 꾸민 장을 그대로 작게 보여 줌

import Link from "next/link";
import { api } from "@/lib/api";
import { kstDate, weekdayLabel } from "@/lib/date";
import { isBlank, photoIds } from "@/lib/diary";
import { trackName } from "@/lib/bgm";
import { useLoad } from "@/lib/hooks";
import { MiniDay, readDay } from "./DiaryPaper";

export function TodayPage() {
  const day = kstDate();
  const { data } = useLoad(async () => {
    const draft = readDay(await api.getDiary(day));
    return { draft, urls: await api.photoUrls(photoIds(draft)) };
  }, [day]);
  const draft = data?.draft;
  const blank = !draft || isBlank(draft);
  return (
    <Link href="/binder/diary" className="flat flex items-center gap-6 active:opacity-80">
      <span className="relative block w-[42%] shrink-0 -rotate-2">
        <span className="block overflow-hidden rounded-[3px_8px_8px_3px] shadow-[0_1px_2px_rgb(30_22_30/0.25),0_12px_20px_-10px_rgb(30_22_30/0.45)]">
          {draft ? <MiniDay day={day} draft={draft} urls={data.urls} /> : <span className="block aspect-[0.66] bg-ink/5" />}
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/stickers/dotbow.webp" alt="" className="absolute -top-5 -right-5 w-[74px] rotate-12 drop-shadow-[0_3px_3px_rgb(40_16_28/0.3)]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] text-sub">
          {Number(day.slice(5, 7))}월 {Number(day.slice(8))}일 {weekdayLabel(day)}요일
        </span>
        <span className="mt-1 line-clamp-3 display text-[23px] leading-[1.3] font-bold tracking-[-0.04em] break-keep">{!data ? "" : draft?.note.trim() || (blank ? "오늘 장은 아직 백지" : "오늘도 한 장 채움")}</span>
        {!!draft?.bgm.length && <span className="mt-1.5 block truncate text-[13px] text-sub">♪ {trackName(draft.bgm[0])}</span>}
        <span className="grad-primary key-sm mt-4 inline-flex h-10 items-center px-4.5 text-[14px] font-semibold">
          {blank ? "쓰러 가기" : "이어서 꾸미기"}
        </span>
      </span>
    </Link>
  );
}
