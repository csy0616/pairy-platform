"use client";

// 필터: 사진 색감 + 꾸밈 세트(선택). 세트는 기본으로 배경 · 프레임만 바꾸고, 켜면 낙서와 스티커까지 채워 줌

import { useEffect, useState } from "react";
import { patternThumb } from "@/lib/booth/patterns";
import { PRESETS, PRESET_IDS, type PresetId } from "@/lib/booth/presets";
import { BASE_LABEL, FILTERS_FOR, type Base } from "@/lib/booth/recommend";
import { toneThumb } from "@/lib/booth/scene";
import { TONES, TONE_IDS, type ToneId } from "@/lib/booth/tone";
import { Toggle, cx } from "@/components/ui";
import { Slot } from "./Digicam";
import { useIsClient } from "./PatternPicker";

type Props = { cut: Blob; tone: ToneId; preset: PresetId | null; busy: boolean; onTone: (t: ToneId) => void; onPreset: (p: PresetId, withDeco: boolean) => void };

export function FilterPanel({ cut, tone, preset, busy, onTone, onPreset }: Props) {
  const client = useIsClient();
  const [thumbs, setThumbs] = useState<Partial<Record<ToneId, string>>>({});
  const [withDeco, setWithDeco] = useState(false);
  const [base, setBase] = useState<Base | "all">("all");
  const list: ToneId[] = base === "all" ? TONE_IDS : ["none", ...FILTERS_FOR[base]];

  useEffect(() => {
    let alive = true;
    (async () => {
      for (const t of TONE_IDS) {
        const url = await toneThumb(cut, t);
        if (!alive) return;
        setThumbs((m) => ({ ...m, [t]: url }));
      }
    })().catch(() => {});
    return () => {
      alive = false;
    };
  }, [cut]);

  return (
    <div className={cx("space-y-5", busy && "pointer-events-none opacity-60")} aria-busy={busy}>
      <section>
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="text-[14px] font-bold">사진 필터</h2>
          <Slot
            label="어울리는 톤"
            className="w-[200px]"
            value={base}
            options={[
              { id: "all", label: "전체" },
              { id: "cool", label: BASE_LABEL.cool },
              { id: "warm", label: BASE_LABEL.warm },
            ]}
            onChange={setBase}
          />
        </div>
        <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 py-1.5">
          {list.map((t) => (
            <button key={t} aria-pressed={tone === t} onClick={() => onTone(t)} className="w-16 shrink-0 text-center">
              <span className={cx("tile block size-16 bg-ink/10 bg-cover", tone === t && "is-on")} style={thumbs[t] ? { backgroundImage: `url(${thumbs[t]})` } : undefined} />
              <span className={cx("mt-1 block truncate text-[11px]", tone === t ? "font-bold" : "text-sub")}>{TONES[t].label}</span>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-[14px] font-bold">꾸밈 세트</h2>
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="text-[13px] text-sub">{withDeco ? "낙서까지 채워요. 지금 꾸민 건 바뀌어요" : "배경과 프레임만 바꿔요"}</p>
          <span className="flex shrink-0 items-center gap-2 text-[13px]">
            낙서까지
            <Toggle label="낙서까지 채우기" checked={withDeco} onChange={setWithDeco} />
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {PRESET_IDS.map((id) => (
            <button
              key={id}
              aria-label={`${PRESETS[id].label} 세트`}
              aria-pressed={preset === id}
              onClick={() => onPreset(id, withDeco)}
              className={cx("flex h-14 items-center justify-center tile", preset === id && "is-on")}
              style={client ? { background: `url(${patternThumb(PRESETS[id].scene)}) center/cover` } : undefined}
            >
              <span className="bg-[#fff] px-2.5 py-0.5 text-[13px] font-semibold text-[#1f1a22]">{PRESETS[id].label}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
