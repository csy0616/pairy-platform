"use client";

// 마이 > 편지로 받기: 켜고 끄기, 실링 색, 미리 보기

import { useState } from "react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/hooks";
import { SEALS, letterOn, type SealPick } from "@/lib/letter";
import { setLetterPrefs, useLetterPrefs } from "@/lib/letter-store";
import { Letter } from "@/components/fx/Letter";
import { PochaFront } from "@/components/PochaCard";
import { SettingsItem } from "@/components/SettingsList";
import { Toggle, cx } from "@/components/ui";
import type { Purpose } from "@/lib/types";

export function LetterSettings({ purpose }: { purpose: Purpose | null }) {
  const prefs = useLetterPrefs();
  const on = letterOn(prefs, purpose);
  const { data: card } = useLoad(() => api.getMyCard());
  const [show, setShow] = useState(false);
  return (
    <>
      <SettingsItem title="편지로 받기" desc="명함과 사진을 받으면 봉투부터 열려요">
        <Toggle label="편지로 받기" checked={on} onChange={(v) => setLetterPrefs({ on: v })} />
      </SettingsItem>
      {on && (
        <div className="pb-3">
          <div role="radiogroup" aria-label="실링 색" className="grid grid-cols-4 gap-1.5">
            {(Object.keys(SEALS) as SealPick[]).map((s) => (
              <button key={s} role="radio" aria-checked={prefs.seal === s} onClick={() => setLetterPrefs({ seal: s })} className={cx("flex min-h-[74px] flex-col items-center justify-end gap-1.5 rounded-[4px] pb-2 text-[12px]", prefs.seal === s ? "bg-ink/8 font-bold ring-2 ring-(--t-accent)" : "text-sub")}>
                {s === "theme" ? (
                  <span className="flex">
                    {(["pink", "mint", "red"] as const).map((c, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={c} src={`/letter/seal-${c}.webp`} alt="" className={cx("size-7 object-contain", i > 0 && "-ml-3.5")} />
                    ))}
                  </span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/letter/seal-${s}.webp`} alt="" className="size-9 object-contain" />
                )}
                {SEALS[s]}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 text-[13px] text-sub">
            <p>봉투 색은 고른 테마를 따라가요</p>
            <button onClick={() => setShow(true)} disabled={!card} className="min-h-11 shrink-0 font-semibold text-ink underline underline-offset-4">
              미리 보기
            </button>
          </div>
        </div>
      )}
      {show && card && (
        <Letter from={{ id: card.id, name: card.nickname }} to="친구" title="Nice to meet you" text={`${card.nickname}님의 명함이 도착했어요`} note={card.bio} action="닫기" onDone={() => setShow(false)}>
          <PochaFront card={card} edge={card.card_theme} className="w-[46%] rotate-[-3deg] drop-shadow-[0_5px_8px_rgb(40_16_28/0.3)]" />
        </Letter>
      )}
    </>
  );
}
