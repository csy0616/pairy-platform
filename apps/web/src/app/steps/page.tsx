"use client";

// 걸음 수 자세히: 오늘 걸음(실시간) · 목표 달성률 · 최근 7일 · 하루 목표 바꾸기
//   데이터: daily_steps (키링이 올림) + profiles.step_goal

import { useState } from "react";
import { api } from "@/lib/api";
import { useLoad, useNow } from "@/lib/hooks";
import { kstDate, timeAgo, weekdayLabel } from "@/lib/date";
import { n } from "@/lib/format";
import { ErrorState, Loading, StatRow, TopBar, cx } from "@/components/ui";
import { IconChevron } from "@/components/icons";
import { GoalSheet, useLiveSteps } from "@/components/Steps";
import { Stepper } from "@/components/Stepper";
import type { StepsData } from "@/lib/types";

export default function StepsPage() {
  const { data, setData, error, loading, reload } = useLoad(() => api.getSteps());
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "걸음 수를 불러오지 못했어요."} onRetry={() => reload()} />;
  return <Steps data={data} onGoal={(goal) => setData({ ...data, goal })} />;
}

/** 목표를 채운 날은 무늬 있는 리본, 못 채운 날은 민무늬 */
const HIT = ["dot", "gg", "bd", "st"];
const MISS = ["pale", "white"];

function Steps({ data, onGoal }: { data: StepsData; onGoal: (goal: number) => void }) {
  const { steps, updatedAt, pulse } = useLiveSteps({ steps: data.today, updatedAt: data.updatedAt });
  const now = useNow(5000);
  const [goalOpen, setGoalOpen] = useState(false);
  const goal = data.goal;
  const pct = Math.round((steps / goal) * 100);
  const km = (steps * 0.7) / 1000;

  // 오늘 값은 실시간 값으로 바꿔 끼움
  const today = kstDate();
  const week = data.week.map((d) => (d.day === today ? { ...d, steps } : d));
  const max = Math.max(goal, ...week.map((d) => d.steps)) * 1.1;
  const hit = week.filter((d) => d.steps >= goal).length;
  const avg = Math.round(week.reduce((a, d) => a + d.steps, 0) / week.length);

  return (
    <main className="relative px-5">
      <TopBar back="/home" title="걸음 수" className="-mx-5" />

      <section>
        <Stepper steps={steps} goal={goal} pulse={pulse} />
        <p className="mt-2 text-center text-[13px] text-sub">{updatedAt && now ? `키링에서 ${timeAgo(updatedAt, now)} 받음` : "키링이 걸음을 보내면 바로 바뀌어요"}</p>
      </section>

      <StatRow
        className="mt-7"
        items={[
          ["달성률", `${pct}%`],
          ["거리", `${km.toFixed(1)}km`],
          ["칼로리", `${n(Math.round(steps * 0.04))}kcal`],
        ]}
      />

      <section className="flat mt-10">
        <h2 className="text-[23px] font-bold tracking-[-0.03em]">최근 7일</h2>
        <p className="mt-1 text-[14px] text-sub">
          하루 평균 {n(avg)}걸음, 목표는 {hit}일 채웠어요
        </p>

        {/* 봉에 건 리본 일곱 줄. 많이 걸은 날일수록 길게 내려옴 */}
        <div className="relative mt-6 h-[252px]">
          <div aria-hidden className="absolute inset-x-0 top-0 z-10 h-[9px] rounded-full bg-[linear-gradient(#fff,#cfcbce_35%,#8c868a_70%,#d9d5d7)] shadow-[0_2px_3px_rgb(40_16_28/0.35)]" />
          <div aria-hidden className="absolute inset-x-0 z-20 border-t border-dashed border-ink/45" style={{ top: 6 + (goal / max) * 206 }} />
          <div className="absolute inset-x-1 inset-y-0 top-[5px] flex justify-between gap-1.5">
            {week.map((d, i) => {
              const isToday = d.day === today;
              const kind = isToday ? "hot" : d.steps >= goal ? HIT[i % HIT.length] : MISS[i % MISS.length];
              return (
                <div key={d.day} className="flex flex-1 flex-col items-center">
                  <div className="w-full max-w-[42px] bg-bottom bg-no-repeat drop-shadow-[0_2px_2px_rgb(40_16_28/0.28)] transition-[height] duration-700" style={{ backgroundImage: `url(/ui/ribbon-${kind}.webp)`, backgroundSize: "100% auto", height: Math.max(20, (d.steps / max) * 206) }} />
                  <span className={cx("mt-1 font-serif text-[16px] leading-tight", isToday ? "text-ink" : "text-ink-2")}>{d.steps >= 1000 ? `${(d.steps / 1000).toFixed(1)}k` : d.steps}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-1 flex justify-between gap-1.5 px-1">
          {week.map((d) => (
            <span key={d.day} className={cx("flex-1 text-center text-[12px]", d.day === today ? "font-bold" : "text-sub")}>
              {d.day === today ? "오늘" : weekdayLabel(d.day)}
            </span>
          ))}
        </div>
      </section>

      <button onClick={() => setGoalOpen(true)} className="flat mt-8 flex min-h-[56px] w-full items-center gap-2.5 text-left active:opacity-60">
        <span className="text-[16px] font-medium">하루 목표</span>
        <span aria-hidden className="leader" />
        <span className="font-serif text-[20px]">{n(goal)}걸음</span>
        <IconChevron size={13} />
      </button>
      <p className="mt-2 text-[13px] text-sub">키링을 가방에 달고 걸으면 저절로 세요</p>

      <GoalSheet open={goalOpen} goal={goal} onClose={() => setGoalOpen(false)} onSaved={onGoal} />
    </main>
  );
}
