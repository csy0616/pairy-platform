"use client";

// 테마: 고르면 바로 적용 (저장 버튼 없음). 이 기기에만 저장

import { useRef, useState } from "react";
import { BACKGROUNDS, BACKGROUND_IDS, THEMES, THEME_IDS, type BackgroundId } from "@/lib/theme";
import { setBackgroundPhoto, setThemePrefs, useThemePrefs } from "@/lib/theme-store";
import { setSeason, useSeason } from "@/lib/occasion-store";
import { resizeFile } from "@/lib/image";
import { Glass, Toggle, TopBar, cx, useToast } from "@/components/ui";
import { SkinPicker } from "@/components/booth/SkinPicker";
import { KeyringPicker } from "@/components/KeyringPicker";
import { IconCheck } from "@/components/icons";

export default function ThemePage() {
  const toast = useToast();
  const prefs = useThemePrefs();
  const season = useSeason();
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pickBg = (bg: BackgroundId) => (bg === "photo" ? file.current?.click() : setThemePrefs({ bg }));

  const onPhoto = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      const c = await resizeFile(f, 1280);
      if (!setBackgroundPhoto(c.toDataURL("image/jpeg", 0.72))) toast("사진이 너무 커요. 다른 사진을 골라 주세요.");
    } catch {
      toast("이 사진은 열 수 없어요");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="px-5 pb-6">
      <TopBar back="/my" title="테마" className="-mx-5" />

      <Glass className="divide-y divide-ink/5 rounded-[3px] px-4 py-1">
        {THEME_IDS.map((id) => {
          const on = prefs.theme === id;
          const t = THEMES[id];
          return (
            <button
              key={id}
              role="radio"
              aria-checked={on}
              onClick={() => setThemePrefs({ theme: id, bg: "auto" })}
              className="flex w-full items-center gap-3.5 py-3.5 text-left"
            >
              <span aria-hidden className="key size-12 shrink-0" style={{ background: t.accent }} />
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold">{t.label}</span>
                <span className="block text-[13px] text-sub">{t.desc}</span>
              </span>
              <span className={cx("flex size-6 items-center justify-center border border-ink", on && "border-(--t-accent) bg-(--t-accent) text-white")}>
                {on && <IconCheck size={14} />}
              </span>
            </button>
          );
        })}
      </Glass>

      <h2 className="mt-7 mb-2.5 px-1 text-[16px] font-bold">배경</h2>
      <div className="grid grid-cols-3 gap-2.5">
        {BACKGROUND_IDS.map((id) => {
          const on = prefs.bg === id;
          return (
            <button key={id} aria-pressed={on} disabled={busy} onClick={() => pickBg(id)} className="text-center">
              <span
                className={cx(
                  "flex h-20 items-center justify-center overflow-hidden rounded-[3px] text-[22px] text-sub ring-1 ring-ink/10",
                  !["auto", "photo"].includes(id) && `pt-${id}`,
                  on && "ring-[2.5px] ring-(--t-accent)",
                )}
                style={id === "auto" ? { background: THEMES[prefs.theme].bg } : id === "photo" ? { background: "var(--bg-photo, var(--t-track)) center/cover" } : undefined}
              >
                {id === "photo" && !on && (busy ? "…" : "+")}
              </span>
              <span className={cx("mt-1.5 block text-[12px]", on ? "font-bold" : "text-sub")}>{BACKGROUNDS[id]}</span>
            </button>
          );
        })}
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          onPhoto(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <h2 className="mt-7 mb-2.5 px-1 text-[16px] font-bold">키링</h2>
      <KeyringPicker />

      <h2 className="mt-7 mb-2.5 px-1 text-[16px] font-bold">카메라</h2>
      <SkinPicker />

      <Glass className="mt-7 divide-y divide-ink/5 rounded-[3px] px-4 py-1">
        {prefs.theme === "mono" && (
          <Row title="밤에는 다크 모드" desc="저녁 7시부터 아침 7시까지 블랙 바탕">
            <Toggle label="밤에는 다크 모드" checked={prefs.nightDark} onChange={(nightDark) => setThemePrefs({ nightDark })} />
          </Row>
        )}
        <Row title="화면에 날씨 효과" desc="눈이나 비가 오면 화면에도 내려요. 기념일에는 눈이나 하트가 내려요">
          <Toggle label="화면에 날씨 효과" checked={season.sky} onChange={(sky) => setSeason({ sky })} />
        </Row>
        <Row title="그룹 화면은 그룹 테마로 보기" desc="방장이 고른 테마로 같이 봐요">
          <Toggle label="그룹 화면은 그룹 테마로 보기" checked={prefs.useFamTheme} onChange={(useFamTheme) => setThemePrefs({ useFamTheme })} />
        </Row>
      </Glass>
      <p className="mt-3 px-1 text-[12px] text-sub">테마는 이 기기에만 저장돼요. 배경 사진은 서버로 올리지 않아요.</p>
    </main>
  );
}

function Row({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold">{title}</p>
        <p className="text-[13px] text-sub">{desc}</p>
      </div>
      {children}
    </div>
  );
}
