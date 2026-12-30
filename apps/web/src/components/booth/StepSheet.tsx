"use client";

// 꾸민 단계: 지금까지 한 일을 새것부터. 누르면 그때로 돌아가고, 다시 앞 단계를 눌러 되살릴 수 있음

import { Button, Sheet, cx } from "@/components/ui";
import type { Steps } from "@/lib/history";

export function StepSheet({ open, history, exit, onExit, onClose }: { open: boolean; history: Steps; /** 나가는 단추 글. 없으면 단추도 없음 */ exit?: string; onExit: () => void; onClose: () => void }) {
  const { steps, at, jump } = history;
  const rows = ["처음 상태", ...steps];
  return (
    <Sheet open={open} onClose={onClose}>
      <h2 className="text-[22px] font-bold">{exit ? "어디로 돌아갈까요?" : "꾸민 단계"}</h2>
      <p className="mt-1 text-[14px] text-sub">누른 단계로 돌아가요. 다시 앞으로 올 수도 있어요</p>
      <ol className="-mx-5 mt-3 max-h-[44dvh] overflow-y-auto px-5">
        {rows
          .map((label, i) => ({ label, i }))
          .reverse()
          .map(({ label, i }) => (
            <li key={i}>
              <button aria-current={i === at ? "step" : undefined} onClick={() => (jump(i), onClose())} className={cx("flex min-h-12 w-full items-center gap-3 border-b border-ink/10 text-left text-[16px]", i === at ? "font-bold" : i > at && "text-sub")}>
                <span className="num w-7 shrink-0 text-[15px] text-sub">{i || ""}</span>
                <span className="min-w-0 flex-1 truncate">{label}</span>
                {i === at && <span className="shrink-0 bg-ink/8 px-2 py-1 text-[12px] font-semibold">지금</span>}
                {i === at - 1 && <span className="shrink-0 text-[13px] font-semibold text-(--t-accent)">바로 전</span>}
              </button>
            </li>
          ))}
      </ol>
      {exit && (
        <Button variant="glass" className="mt-4" onClick={onExit}>
          {exit}
        </Button>
      )}
      <Button className="mt-2.5 mb-2" onClick={onClose}>
        계속 꾸미기
      </Button>
    </Sheet>
  );
}
