"use client";

import { useState } from "react";
import type { DecoFont, FontLang } from "@/lib/booth/fonts";
import { fontName, pickable } from "@/lib/font-prefs";
import { useFontPrefs } from "@/lib/font-store";
import { FontManager, FontSample, LangTabs } from "@/components/FontManager";
import { Button, Sheet, cx } from "@/components/ui";

/** 일기 글씨체. 쓴 글로 미리 보여 줌 */
export function FontSheet({ open, value, sample, onPick, onClose }: { open: boolean; value: DecoFont; sample: string; onPick: (f: DecoFont) => void; onClose: () => void }) {
  const prefs = useFontPrefs();
  const [lang, setLang] = useState<FontLang | "all">("all");
  const [managing, setManaging] = useState(false);
  const text = sample.trim().split("\n")[0].slice(0, 14);
  if (managing)
    return (
      <Sheet open={open} onClose={() => (setManaging(false), onClose())}>
        <h3 className="mb-3 text-[20px] font-bold">글씨체 관리</h3>
        <FontManager />
        <Button className="sticky bottom-2 mt-3" onClick={() => setManaging(false)}>
          완료
        </Button>
      </Sheet>
    );
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="text-[20px] font-bold">일기 글씨체</h3>
      <div className="mt-1 mb-2 flex items-center justify-between">
        <LangTabs value={lang} onChange={setLang} />
        <button onClick={() => setManaging(true)} className="h-10 text-[14px] text-ink-2 underline underline-offset-4">
          글씨체 관리
        </button>
      </div>
      <div role="radiogroup" aria-label="일기 글씨체" className="grid grid-cols-2 gap-2">
        {pickable(prefs, lang, value).map((f) => (
          <button key={f} role="radio" aria-checked={value === f} aria-label={fontName(prefs, f)} onClick={() => onPick(f)} className={cx("min-w-0 rounded-[4px] bg-ink/5 px-3 py-3 text-left", value === f && "ring-2 ring-(--t-accent) ring-inset")}>
            <FontSample font={f} text={text} size={19} />
            <span className={cx("mt-1 block truncate text-[12px]", value === f ? "font-bold" : "text-sub")}>{fontName(prefs, f)}</span>
          </button>
        ))}
      </div>
      <Button className="mt-5 mb-2" onClick={onClose}>
        완료
      </Button>
    </Sheet>
  );
}
