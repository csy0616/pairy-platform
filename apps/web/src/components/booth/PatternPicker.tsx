"use client";

import { useState, useSyncExternalStore } from "react";
import { PATTERN_GROUPS, PATTERNS, patternThumb, type PatternId } from "@/lib/booth/patterns";
import { cx } from "@/components/ui";

const never = () => () => {};
/** 무늬 그림은 canvas 로 만들어서 브라우저에서만 있음 */
export const useIsClient = () => useSyncExternalStore(never, () => true, () => false);

/** 무늬 고르기: 묶음을 고르면 그 묶음의 무늬가 칸칸이 */
export function PatternPicker({ value, onChange }: { value: PatternId | null; onChange: (id: PatternId) => void }) {
  const client = useIsClient();
  const [group, setGroup] = useState(() => PATTERN_GROUPS.find((g) => value && g.items.includes(value))?.id ?? "basic");
  return (
    <div>
      <div role="radiogroup" aria-label="무늬 묶음" className="flex gap-1.5">
        {PATTERN_GROUPS.map((g) => (
          <button key={g.id} role="radio" aria-checked={group === g.id} onClick={() => setGroup(g.id)} className={cx("key-sm h-10 flex-1 text-[13px] font-semibold", group === g.id ? "grad-primary key-down" : "key")}>
            {g.label}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-5 gap-x-2 gap-y-2.5">
        {PATTERN_GROUPS.find((g) => g.id === group)!.items.map((id) => (
          <button key={id} aria-label={PATTERNS[id].label} aria-pressed={value === id} onClick={() => onChange(id)} className="min-w-0 text-center">
            <span className={cx("tile block aspect-square", value === id && "is-on")} style={client ? { background: `url(${patternThumb(id)}) center/cover` } : undefined} />
            <span className={cx("mt-1 block truncate text-[11px]", value === id ? "font-bold" : "text-sub")}>{PATTERNS[id].label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
