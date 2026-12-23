"use client";

import { DECO_FONTS, type DecoFont } from "@/lib/booth/deco";
import { Button, Sheet, cx } from "@/components/ui";

/** 일기 글씨체. 쓴 글로 미리 보여 줌 */
export function FontSheet({ open, value, sample, onPick, onClose }: { open: boolean; value: DecoFont; sample: string; onPick: (f: DecoFont) => void; onClose: () => void }) {
  const text = sample.trim().split("\n")[0].slice(0, 14) || "오늘도 좋은 하루";
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="mb-3 text-[20px] font-bold">일기 글씨체</h3>
      <div role="radiogroup" aria-label="일기 글씨체" className="grid grid-cols-2 gap-2">
        {(Object.keys(DECO_FONTS) as DecoFont[]).map((f) => {
          const { css, weight, label, scale } = DECO_FONTS[f];
          return (
            <button key={f} role="radio" aria-checked={value === f} aria-label={label} onClick={() => onPick(f)} className={cx("rounded-[4px] bg-ink/5 px-3 py-3 text-left", value === f && "ring-2 ring-(--t-accent) ring-inset")}>
              <span className="flex h-8 items-center overflow-hidden whitespace-nowrap" style={{ fontFamily: css, fontWeight: weight, fontSize: 19 * scale, lineHeight: 1 }}>
                {text}
              </span>
              <span className={cx("mt-1 block text-[12px]", value === f ? "font-bold" : "text-sub")}>{label}</span>
            </button>
          );
        })}
      </div>
      <Button className="mt-5 mb-2" onClick={onClose}>
        완료
      </Button>
    </Sheet>
  );
}
