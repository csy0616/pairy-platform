"use client";

import { useSyncExternalStore } from "react";
import { PATTERNS, patternThumb, type PatternId } from "@/lib/booth/patterns";
import { cx } from "@/components/ui";

const never = () => () => {};
/** 무늬 그림은 canvas 로 만들어서 브라우저에서만 있음 */
export const useIsClient = () => useSyncExternalStore(never, () => true, () => false);

export function PatternPicker({ ids, value, onChange }: { ids: PatternId[]; value: PatternId | null; onChange: (id: PatternId) => void }) {
  const client = useIsClient();
  return (
    <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 py-1">
      {ids.map((id) => (
        <button key={id} aria-pressed={value === id} onClick={() => onChange(id)} className="w-16 shrink-0 text-center">
          <span
            className={cx("block size-16 rounded-[14px] ring-1 ring-ink/15", value === id && "ring-[3px] ring-(--t-accent)")}
            style={client ? { background: `url(${patternThumb(id)}) center/cover` } : undefined}
          />
          <span className={cx("mt-1 block truncate text-[11px]", value === id ? "font-bold" : "text-sub")}>{PATTERNS[id].label}</span>
        </button>
      ))}
    </div>
  );
}
