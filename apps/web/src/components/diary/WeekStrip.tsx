"use client";

import { shiftDay, weekdayLabel } from "@/lib/date";
import { cx } from "@/components/ui";
import { IconBack, IconChevron } from "@/components/icons";

/** 한 주 달력. 날짜를 누르면 그날까지 종이가 넘어감 */
export function WeekStrip({ day, today, days, onGo }: { day: string; today: string; days: string[]; onGo: (d: string) => void }) {
  const back = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7; // 월요일부터
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(day, i - back));
  const next = [shiftDay(day, 7), today].sort()[0];
  return (
    <section aria-label="날짜 고르기">
      <div className="flex h-9 items-center">
        <label className="relative flex cursor-pointer items-center gap-1 text-[17px] font-bold">
          {Number(day.slice(5, 7))}월 <span className="text-[13px] font-medium text-sub">{day.slice(0, 4)}</span>
          <IconChevron size={14} className="rotate-90 text-sub" />
          <input type="date" aria-label="날짜로 가기" value={day} max={today} onChange={(e) => e.target.value && e.target.value <= today && onGo(e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
        <span className="flex-1" />
        {day !== today && (
          <button onClick={() => onGo(today)} className="mr-1 h-8 rounded-full bg-ink/6 px-3 text-[13px] font-bold">
            오늘
          </button>
        )}
        <button aria-label="지난주" onClick={() => onGo(shiftDay(day, -7))} className="flex size-9 items-center justify-center">
          <IconBack size={17} />
        </button>
        <button aria-label="다음 주" disabled={day >= today} onClick={() => onGo(next)} className="flex size-9 items-center justify-center disabled:opacity-25">
          <IconChevron size={17} />
        </button>
      </div>
      <div className="mt-1 grid grid-cols-7">
        {week.map((d) => (
          <button key={d} disabled={d > today} aria-current={d === day ? "date" : undefined} aria-label={`${Number(d.slice(8))}일 ${weekdayLabel(d)}요일${days.includes(d) ? ", 일기 있음" : ""}`} onClick={() => onGo(d)} className="flex flex-col items-center gap-0.5 text-[11px] text-sub disabled:opacity-30">
            {weekdayLabel(d)}
            <span className={cx("flex size-9 items-center justify-center rounded-full text-[16px] font-bold tabular-nums", d === day ? "grad-primary" : d === today ? "text-violet" : "text-ink")}>{Number(d.slice(8))}</span>
            <i aria-hidden className={cx("size-1 rounded-full", days.includes(d) ? "accent-fill" : "bg-transparent")} />
          </button>
        ))}
      </div>
    </section>
  );
}
