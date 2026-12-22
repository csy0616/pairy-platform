"use client";

// 모아보기: 써 둔 날들을 달마다 갤러리처럼. 화면에 들어온 달만 불러옴

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { weekdayLabel } from "@/lib/date";
import { photoIds } from "@/lib/diary";
import { errorMessage } from "@/lib/errors";
import { Spinner } from "@/components/ui";
import { MiniDay, readDay } from "./DiaryPaper";
import type { DiaryDraft } from "@/lib/diary";

export function DiaryGallery({ days, onOpen }: { days: string[]; onOpen: (day: string) => void }) {
  const months = [...new Set(days.map((d) => d.slice(0, 7)))].sort().reverse();
  if (!months.length)
    return (
      <p className="py-24 text-center text-[15px] leading-relaxed text-sub">
        아직 쓴 날이 없어요
        <br />
        오늘부터 한 장씩 모여요
      </p>
    );
  return (
    <div className="space-y-8">
      {months.map((m) => (
        <Month key={m} month={m} count={days.filter((d) => d.startsWith(m)).length} onOpen={onOpen} />
      ))}
    </div>
  );
}

function Month({ month, count, onOpen }: { month: string; count: number; onOpen: (day: string) => void }) {
  const box = useRef<HTMLElement>(null);
  const [data, setData] = useState<{ days: { day: string; draft: DiaryDraft }[]; urls: Record<string, string> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let alive = true;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        try {
          const days = (await api.getDiaryMonth(month)).map((d) => ({ day: d.day, draft: readDay(d) }));
          const urls = await api.photoUrls([...new Set(days.flatMap((d) => photoIds(d.draft)))]);
          if (alive) setData({ days, urls });
        } catch (err) {
          if (alive) setError(errorMessage(err));
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [month]);
  return (
    <section ref={box}>
      <h2 className="mb-3 flex items-baseline gap-2 text-[20px] font-bold">
        {Number(month.slice(5))}월 <span className="text-[13px] font-medium text-sub">{month.slice(0, 4)} · {count}장</span>
      </h2>
      {error ? (
        <p className="text-[14px] text-sub">{error}</p>
      ) : !data ? (
        <div className="flex h-40 items-center justify-center">
          <Spinner />
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-x-3 gap-y-4">
          {data.days.map(({ day, draft }) => (
            <button key={day} aria-label={`${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일 ${weekdayLabel(day)}요일 일기 열기${draft.note && `, ${draft.note}`}`} onClick={() => onOpen(day)} className="rounded-[10px] text-left shadow-[0_8px_18px_-10px_rgb(30_22_30/0.45)] transition active:scale-[0.97]">
              <MiniDay day={day} draft={draft} urls={data.urls} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
