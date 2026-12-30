"use client";

// 탭 안의 갈래. 어느 화면에서나 맨 위 같은 자리에 있어서 서로 오갈 수 있음

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { SECTIONS, type SectionId } from "@/lib/nav";
import { PenLine } from "@/components/PenLine";
import { IconBack } from "@/components/icons";
import { cx, goBack } from "@/components/ui";

export function SectionTabs({ section, current, right }: { section: SectionId; current: string; right?: ReactNode }) {
  const router = useRouter();
  const { tabs, label } = SECTIONS[section];
  return (
    <header className="topbar sticky top-0 z-20 -mx-5">
      <div aria-hidden className="dots h-[calc(env(safe-area-inset-top)+10px)]" />
      <div className="flex h-[60px] items-center gap-1 px-5">
        <button aria-label="뒤로" onClick={() => goBack(router, "/home")} className="-ml-3 flex size-11 shrink-0 items-center justify-center text-ink">
          <IconBack size={20} />
        </button>
        <nav aria-label={label} className="flex min-w-0 flex-1 gap-4">
          {tabs.map((t) => {
            const on = t.href === current;
            const cls = cx("display relative flex min-h-11 items-center text-[24px] leading-none font-bold tracking-[-0.045em] whitespace-nowrap", on ? "text-ink" : "text-ink/45");
            return on ? (
              <h1 key={t.href} aria-current="page" className={cls}>
                {t.label}
                <PenLine className="absolute inset-x-0 bottom-0 h-2 w-full text-(--t-accent)" />
              </h1>
            ) : (
              <Link key={t.href} href={t.href} className={cls}>
                {t.label}
              </Link>
            );
          })}
        </nav>
        <div className="shrink-0">{right}</div>
      </div>
    </header>
  );
}
