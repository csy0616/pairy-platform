"use client";

// 글씨체 고르는 줄: 언어로 거르고, 즐겨찾기가 먼저. 끝의 단추로 그 자리에서 글씨체를 받거나 지움

import { useEffect, useState } from "react";
import { fontInfo, loadFont, type DecoFont, type FontLang } from "@/lib/booth/fonts";
import { toMiddle } from "@/lib/scroll";
import { fontName, pickable } from "@/lib/font-prefs";
import { useFontPrefs } from "@/lib/font-store";
import { FontManager, LangTabs } from "@/components/FontManager";
import { Button, Sheet, cx } from "@/components/ui";

export function FontRow({ value, text, onPick }: { value: DecoFont; /** 지금 쓴 글. 이 글씨체에 없는 글자인지 알려 줌 */ text: string; onPick: (f: DecoFont) => void }) {
  const prefs = useFontPrefs();
  const [lang, setLang] = useState<FontLang | "all">("all");
  const [managing, setManaging] = useState(false);
  const list = pickable(prefs, lang, value);
  return (
    <div>
      <div className="flex items-center justify-between">
        <LangTabs value={lang} onChange={setLang} />
        <button onClick={() => setManaging(true)} className="h-10 text-[13px] text-ink-2 underline underline-offset-4">
          글씨체 관리
        </button>
      </div>
      <div className="flex gap-1 overflow-x-auto pt-0.5 pb-1.5">
        {list.map((f) => (
          <FontChip key={f} font={f} name={fontName(prefs, f)} on={value === f} onClick={() => onPick(f)} />
        ))}
      </div>
      {fontInfo(value).lang !== "ko" && /[가-힣]/.test(text) && <p className="text-[12px] text-sub">이 글씨체에는 한글이 없어서 한글은 기본 글씨로 나와요</p>}
      <FontManagerSheet open={managing} onClose={() => setManaging(false)} />
    </div>
  );
}

function FontChip({ font, name, on, onClick }: { font: DecoFont; name: string; on: boolean; onClick: () => void }) {
  useEffect(() => void loadFont(font), [font]);
  const { css, weight, scale } = fontInfo(font);
  return (
    <button ref={on ? toMiddle : undefined} aria-pressed={on} onClick={onClick} style={{ fontFamily: css, fontWeight: weight, fontSize: 14.5 * scale }} className={cx("key-sm h-10 shrink-0 px-3 leading-none whitespace-nowrap", on ? "grad-primary key-down" : "key")}>
      {name}
    </button>
  );
}

export function FontManagerSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="mb-3 text-[20px] font-bold">글씨체 관리</h3>
      <FontManager />
      <Button className="sticky bottom-2 mt-3" onClick={onClose}>
        완료
      </Button>
    </Sheet>
  );
}
