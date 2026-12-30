"use client";

// 오늘 걸음: 매달려 흔들리는 페어리 키링과 그 아래 목표 막대. 액정의 걸음 수는 실시간

import Link from "next/link";
import { useCountUp } from "@/components/Steps";
import { n } from "@/lib/format";
import { Keyring } from "./Keyring";

export function Stepper({ steps, goal, pulse = 0, href, className }: { steps: number; goal: number; pulse?: number; /** 막대를 누르면 갈 곳 */ href?: string; className?: string }) {
  const shown = useCountUp(steps);
  const left = Math.max(0, goal - steps);
  const info = (
    <>
      <span className="flex items-baseline justify-between">
        <span>
          <b className="font-(family-name:--t-steps) text-[30px] leading-none tracking-[-0.03em] tabular-nums">{n(shown)}</b> <span className="text-[15px]">걸음</span>
        </span>
        <span className="text-[14px] text-sub">{left === 0 ? "오늘 목표를 채웠어요!" : `${n(left)}걸음 남음`}</span>
      </span>
      <span role="progressbar" aria-label="오늘 목표" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(steps, goal)} className="mt-2.5 block h-[7px] overflow-hidden rounded-full bg-ink/10">
        <span className="block h-full rounded-full bg-(--t-accent) transition-[width] duration-700" style={{ width: `${Math.min(100, (steps / Math.max(1, goal)) * 100)}%` }} />
      </span>
    </>
  );
  return (
    <div className={className}>
      <Keyring value={shown} pulse={pulse} className="mx-auto max-w-[360px]" />
      {href ? (
        <Link href={href} aria-label="걸음 수 자세히 보기" className="relative -mt-3 block py-1 active:opacity-70">
          {info}
        </Link>
      ) : (
        <div className="relative -mt-3 py-1">{info}</div>
      )}
    </div>
  );
}
