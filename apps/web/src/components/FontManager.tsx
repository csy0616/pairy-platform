"use client";

// 글씨체 관리: 내 글씨체(즐겨찾기 · 순서 · 이름 · 지우기)와 더 받기. 설정 화면과 꾸미기 안의 시트가 같이 씀

import { useEffect, useState } from "react";
import { FONT_CATALOG, FONT_LANGS, fontInfo, loadFont, readyFont, type DecoFont, type FontLang } from "@/lib/booth/fonts";
import { FONT_NAME_MAX, addFont, fontName, moveFont, removeFont, renameFont, toggleFav } from "@/lib/font-prefs";
import { changeFonts, useFontPrefs } from "@/lib/font-store";
import { Spinner, cx, useToast } from "@/components/ui";
import { IconChevron, IconStar, IconTrash } from "@/components/icons";

/** 그 글씨체로 쓴 한 줄 */
export function FontSample({ font, text, size = 21, className }: { font: DecoFont; text?: string; size?: number; className?: string }) {
  useEffect(() => void loadFont(font), [font]);
  const { css, weight, scale, lang } = fontInfo(font);
  return (
    <span className={cx("flex items-center overflow-hidden whitespace-nowrap", className)} style={{ fontFamily: css, fontWeight: weight, fontSize: size * scale, lineHeight: 1, height: size * 1.7 }}>
      {text || FONT_LANGS[lang].sample}
    </span>
  );
}

export function LangTabs({ value, onChange }: { value: FontLang | "all"; onChange: (l: FontLang | "all") => void }) {
  return (
    <div role="radiogroup" aria-label="글씨체 언어" className="flex gap-4 text-[14px]">
      {(["all", "ko", "en", "ja"] as const).map((l) => (
        <button key={l} role="radio" aria-checked={value === l} onClick={() => onChange(l)} className={cx("relative h-10", value === l ? "font-bold after:absolute after:inset-x-0 after:bottom-1 after:h-[2px] after:bg-current" : "text-sub")}>
          {l === "all" ? "전체" : FONT_LANGS[l].label}
        </button>
      ))}
    </div>
  );
}

export function FontManager() {
  const toast = useToast();
  const prefs = useFontPrefs();
  const [tab, setTab] = useState<"mine" | "more">("mine");
  const [lang, setLang] = useState<FontLang | "all">("all");
  const [editing, setEditing] = useState(false);
  const [getting, setGetting] = useState<DecoFont | null>(null);

  const more = FONT_CATALOG.filter((f) => !prefs.mine.includes(f));
  const list = (tab === "mine" ? prefs.mine : more).filter((f) => lang === "all" || fontInfo(f).lang === lang);

  const get = async (f: DecoFont) => {
    setGetting(f);
    await readyFont(f, 24, `${FONT_LANGS[fontInfo(f).lang].sample} 0123456789`);
    changeFonts((p) => addFont(p, f));
    setGetting(null);
    toast(`${fontInfo(f).label}, 이제 쓸 수 있어요`);
  };

  return (
    <div>
      <div role="tablist" className="flex gap-1.5">
        {(
          [
            ["mine", `내 글씨체 ${prefs.mine.length}`],
            ["more", `더 받기 ${more.length}`],
          ] as const
        ).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => (setTab(id), setEditing(false))} className={cx("key-sm h-11 flex-1 text-[14px] font-semibold", tab === id ? "grad-primary key-down" : "key")}>
            {label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <LangTabs value={lang} onChange={setLang} />
        {tab === "mine" && (
          <button onClick={() => setEditing(!editing)} className="h-10 px-1 text-[14px] font-semibold underline underline-offset-4">
            {editing ? "완료" : "편집"}
          </button>
        )}
      </div>

      <ul className="mt-1">
        {list.map((f) => {
          const name = fontName(prefs, f);
          const fav = prefs.fav.includes(f);
          return (
            <li key={f} className="flex min-h-[74px] items-center gap-2 border-b border-ink/10 py-2">
              <span className="min-w-0 flex-1">
                <FontSample font={f} />
                {editing ? (
                  <input
                    aria-label={`${name} 이름 바꾸기`}
                    defaultValue={name}
                    maxLength={FONT_NAME_MAX}
                    placeholder={fontInfo(f).label}
                    onBlur={(e) => {
                      changeFonts((p) => renameFont(p, f, e.target.value));
                      if (!e.target.value.trim()) e.target.value = fontInfo(f).label;
                    }}
                    onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && e.currentTarget.blur()}
                    className="field mt-1 h-9 w-full text-[16px]"
                  />
                ) : (
                  <span className="block truncate text-[12px] text-sub">{name}</span>
                )}
              </span>
              {tab === "more" ? (
                <button onClick={() => get(f)} disabled={!!getting} aria-label={`${name} 받기`} className="key key-sm flex h-11 w-16 shrink-0 items-center justify-center text-[14px] font-semibold">
                  {getting === f ? <Spinner /> : "받기"}
                </button>
              ) : editing ? (
                <span className="flex shrink-0 gap-1">
                  {([-1, 1] as const).map((by) => (
                    <button key={by} aria-label={`${name} ${by < 0 ? "위로" : "아래로"}`} disabled={prefs.mine.indexOf(f) + by < 0 || prefs.mine.indexOf(f) + by >= prefs.mine.length || lang !== "all"} onClick={() => changeFonts((p) => moveFont(p, f, by))} className="key key-sm flex size-11 items-center justify-center disabled:opacity-40">
                      <IconChevron size={14} className={by < 0 ? "-rotate-90" : "rotate-90"} />
                    </button>
                  ))}
                  <button aria-label={`${name} 지우기`} disabled={prefs.mine.length < 2} onClick={() => (changeFonts((p) => removeFont(p, f)), toast("지웠어요. 더 받기에서 다시 받을 수 있어요"))} className="key key-sm flex size-11 items-center justify-center text-danger disabled:opacity-40">
                    <IconTrash size={18} />
                  </button>
                </span>
              ) : (
                <button aria-label={`${name} 즐겨찾기`} aria-pressed={fav} onClick={() => changeFonts((p) => toggleFav(p, f))} className={cx("flex size-11 shrink-0 items-center justify-center", fav ? "text-(--t-accent)" : "text-mute")}>
                  <IconStar size={22} filled={fav} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="py-10 text-center text-[14px] text-sub">{tab === "more" ? "모두 받았어요" : "이 언어의 글씨체가 없어요. 더 받기에서 골라 보세요"}</p>}
      <p className="mt-4 pb-2 text-[13px] leading-relaxed text-sub">{tab === "mine" ? "즐겨찾기한 글씨체가 고르는 줄 맨 앞에 나와요. 지워도 이미 쓴 글은 그대로 보여요." : "받은 글씨체는 다이어리와 사진 꾸미기에서 쓸 수 있어요. 영어, 일본어 글씨체로 한글을 쓰면 한글은 기본 글씨로 나와요."}</p>
    </div>
  );
}
