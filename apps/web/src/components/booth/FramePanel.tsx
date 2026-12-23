"use client";

// 프레임 고르기: 사진마다 덮는 틀(색을 바꿀 수 있음)과 바깥 종이, 그리고 사람 뒤 배경

import { useState } from "react";
import { FRONTS, FRONT_COLORS, FRONT_GROUPS, type FrontColor, type FrontId } from "@/lib/booth/front";
import type { PatternId } from "@/lib/booth/patterns";
import { cx } from "@/components/ui";
import { FrontThumb, useFrontThumbs } from "./FrontOverlay";
import { PatternPicker } from "./PatternPicker";

export const COLOR_LABEL: Record<FrontColor, string> = { white: "흰색", pink: "핑크", red: "빨강", blue: "파랑", lavender: "라벤더", mint: "민트", black: "검정" };
export type Look = { scene: PatternId | null; front: FrontId; frontColor: FrontColor; frame: PatternId };
type Front = Pick<Look, "front" | "frontColor">;

export function FrontColors({ value, onChange, className }: { value: FrontColor; onChange: (c: FrontColor) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label="프레임 색" className={cx("flex", className)}>
      {(Object.keys(FRONT_COLORS) as FrontColor[]).map((c) => (
        <button key={c} role="radio" aria-label={COLOR_LABEL[c]} aria-checked={value === c} onClick={() => onChange(c)} className="flex h-11 flex-1 items-center justify-center">
          <span className={cx("bead size-7", value === c && "is-on")} style={{ background: FRONT_COLORS[c] }} />
        </button>
      ))}
    </div>
  );
}

export function FrontPicker({ value, aspect, onChange }: { value: Front; aspect: number; onChange: (l: Partial<Front>) => void }) {
  const thumbs = useFrontThumbs(value.frontColor, aspect);
  const [group, setGroup] = useState(() => FRONT_GROUPS.find((g) => g.items.includes(value.front))?.id ?? "basic");
  return (
    <div>
      <FrontColors value={value.frontColor} onChange={(frontColor) => onChange({ frontColor, ...(value.front === "none" && { front: "border" as const }) })} />
      <div role="radiogroup" aria-label="프레임 묶음" className="mt-1.5 flex gap-1">
        {FRONT_GROUPS.map((g) => (
          <button key={g.id} role="radio" aria-checked={group === g.id} onClick={() => setGroup(g.id)} className={cx("key-sm h-10 min-w-0 flex-1 px-0 text-[12px] font-semibold", group === g.id ? "grad-primary key-down" : "key")}>
            {g.label}
          </button>
        ))}
      </div>
      <div className={cx("mt-3 grid gap-x-2 gap-y-3", aspect > 1 ? "grid-cols-3" : "grid-cols-4")}>
        {FRONT_GROUPS.find((g) => g.id === group)!.items.map((id) => (
          <button key={id} aria-pressed={value.front === id} onClick={() => onChange({ front: id })} className="min-w-0 text-center">
            <FrontThumb src={thumbs[id]} aspect={aspect} on={value.front === id} height={aspect > 1 ? 70 : 92} />
            <span className={cx("mt-1.5 block truncate text-[12px]", value.front === id ? "font-bold" : "text-sub")}>{FRONTS[id].label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function ScenePanel({ value, busy, onChange }: { value: PatternId | null; busy: boolean; onChange: (s: PatternId | null) => void }) {
  return (
    <section aria-busy={busy}>
      <div className="mb-2 flex h-11 items-center justify-between gap-3">
        <p className="text-[13px] text-sub">{busy ? "누끼 따는 중…" : "누끼를 따서 뒤 배경만 바꿔요"}</p>
        <button aria-pressed={!value} onClick={() => onChange(null)} disabled={busy} className={cx("key-sm h-10 px-4 text-[13px] font-semibold", value ? "key" : "grad-primary key-down")}>
          원래 배경
        </button>
      </div>
      <div className={cx(busy && "pointer-events-none opacity-50")}>
        <PatternPicker value={value} onChange={onChange} />
      </div>
    </section>
  );
}
