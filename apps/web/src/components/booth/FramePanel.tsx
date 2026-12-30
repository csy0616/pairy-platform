"use client";

// 배경 · 프레임: 사람 뒤 배경, 사람 앞 프레임, 바깥 테두리를 한 화면에서

import { FRONTS, FRONT_COLORS, FRONT_IDS, frontThumb, type FrontColor, type FrontId } from "@/lib/booth/front";
import { PATTERN_IDS, type PatternId } from "@/lib/booth/patterns";
import { cx } from "@/components/ui";
import { PatternPicker, useIsClient } from "./PatternPicker";

const COLOR_LABEL: Record<FrontColor, string> = { white: "흰색", pink: "핑크", red: "빨강", lavender: "라벤더", mint: "민트", black: "검정" };
export type Look = { scene: PatternId | null; front: FrontId; frontColor: FrontColor; frame: PatternId };

export function FramePanel({ look, busy, onScene, onChange }: { look: Look; busy: boolean; onScene: (s: PatternId | null) => void; onChange: (l: Partial<Look>) => void }) {
  const client = useIsClient();
  return (
    <div className="space-y-4">
      <section aria-busy={busy}>
        <div className="mb-1 flex h-9 items-center justify-between">
          <h2 className="text-[14px] font-bold">사진 배경</h2>
          {busy ? (
            <span className="text-[13px] text-sub">사람을 오려 내는 중…</span>
          ) : (
            <button aria-pressed={!look.scene} onClick={() => onScene(null)} className={cx("h-9 rounded-full px-3.5 text-[13px]", look.scene ? "bg-ink/5 font-bold" : "text-sub")}>
              원래 배경
            </button>
          )}
        </div>
        <div className={cx(busy && "pointer-events-none opacity-50")}>
          <PatternPicker ids={PATTERN_IDS} value={look.scene} onChange={onScene} />
        </div>
      </section>
      <section>
        <div className="mb-1 flex min-h-9 items-center justify-between gap-2">
          <h2 className="shrink-0 text-[14px] font-bold">앞 프레임</h2>
          <div className="flex gap-1.5">
            {(Object.keys(FRONT_COLORS) as FrontColor[]).map((c) => (
              <button
                key={c}
                aria-label={`프레임 ${COLOR_LABEL[c]}`}
                aria-pressed={look.frontColor === c}
                onClick={() => onChange({ frontColor: c, front: look.front === "none" ? "heartlace" : look.front })}
                className={cx("size-8 rounded-full ring-1 ring-ink/20", look.frontColor === c && "ring-[3px] ring-(--t-accent) ring-offset-1")}
                style={{ background: FRONT_COLORS[c] }}
              />
            ))}
          </div>
        </div>
        <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 py-1">
          {FRONT_IDS.map((id) => (
            <button key={id} aria-pressed={look.front === id} onClick={() => onChange({ front: id })} className="w-16 shrink-0 text-center">
              <span
                className={cx("block h-20 w-16 rounded-[12px] ring-1 ring-ink/15", look.front === id && "ring-[3px] ring-(--t-accent)")}
                style={client ? { background: `url(${frontThumb(id, look.frontColor)}) center/cover` } : undefined}
              />
              <span className={cx("mt-1 block truncate text-[11px]", look.front === id ? "font-bold" : "text-sub")}>{FRONTS[id].label}</span>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-1 flex h-9 items-center text-[14px] font-bold">바깥 테두리</h2>
        <PatternPicker ids={PATTERN_IDS} value={look.frame} onChange={(frame) => onChange({ frame })} />
      </section>
    </div>
  );
}
