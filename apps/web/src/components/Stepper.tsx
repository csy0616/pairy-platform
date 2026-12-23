"use client";

// 오늘 걸음: 키링에 달린 만보기. 몸통은 3D 로 구운 그림, 색은 테마(--t-device), 액정 글씨는 실시간

import { useCountUp } from "@/components/Steps";
import { kstDate, weekdayLabel } from "@/lib/date";
import { n } from "@/lib/format";
import { cx } from "./ui";

const BLOCKS = 20;

export function Stepper({ steps, goal, pulse = 0, className }: { steps: number; goal: number; pulse?: number; className?: string }) {
  const shown = useCountUp(steps);
  const left = Math.max(0, goal - steps);
  const on = Math.min(BLOCKS, Math.max(steps > 0 ? 1 : 0, Math.floor((steps / Math.max(1, goal)) * BLOCKS)));
  const day = kstDate();
  return (
    <div className={cx("@container relative aspect-[18/12.4] w-full drop-shadow-[0_10px_10px_rgb(40_16_28/0.22)]", className)}>
      <span aria-hidden className="device-body absolute inset-0" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/ui/stepper.webp" alt="" draggable={false} className="absolute inset-0 size-full" />
      <div className="absolute top-[38.7%] left-[8.9%] flex h-[44.4%] w-[62.8%] flex-col justify-between px-[2.6cqw] py-[2.3cqw] font-(family-name:--font-pixel) leading-none text-[#23271f]">
        <p className="flex justify-between text-[3.5cqw]">
          <span>
            {Number(day.slice(5, 7))}.{day.slice(8)} {weekdayLabel(day)}
          </span>
          <span>목표 {n(goal)}</span>
        </p>
        <p className="flex items-end justify-between">
          <span key={pulse} className={cx("text-[12.4cqw] leading-[0.95] tracking-[-0.03em] tabular-nums", pulse > 0 && "lcd-blink")}>
            {n(shown)}
          </span>
          <span className="text-[4.6cqw]">걸음</span>
        </p>
        <div>
          <div role="progressbar" aria-label="오늘 목표" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(steps, goal)} className="flex gap-[0.6cqw]">
            {Array.from({ length: BLOCKS }, (_, i) => (
              <span key={i} className={cx("h-[2.7cqw] flex-1", i < on ? "bg-[#23271f]" : "bg-[#23271f]/12")} />
            ))}
          </div>
          <p className="mt-[1.7cqw] text-[3.5cqw]">{left === 0 ? "오늘 목표를 채웠어요!" : `${n(left)}걸음 남음`}</p>
        </div>
      </div>
      {/* 유리에 비친 창문 */}
      <span aria-hidden className="absolute top-[37.5%] left-[7.6%] h-[47%] w-[65.4%] bg-[linear-gradient(112deg,transparent_38%,rgb(255_255_255/0.2)_38.2%_52%,transparent_52.2%_57%,rgb(255_255_255/0.13)_57.2%_61%,transparent_61.2%)]" />
    </div>
  );
}
