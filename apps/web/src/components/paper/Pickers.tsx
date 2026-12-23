"use client";

import { MEMO_TINTS, type MemoTint } from "@/lib/memo";
import { FORMS, type SlipForm } from "@/lib/receipt-draw";
import { cx } from "@/components/ui";

export function TintDots({ value, onChange }: { value: MemoTint; onChange: (t: MemoTint) => void }) {
  return (
    <div role="radiogroup" aria-label="종이 색" className="flex justify-center gap-2.5">
      {(Object.keys(MEMO_TINTS) as MemoTint[]).map((t) => (
        <button
          key={t}
          role="radio"
          aria-label={MEMO_TINTS[t].label}
          aria-checked={value === t}
          onClick={() => onChange(t)}
          className={cx("size-9 rounded-full ring-1 ring-ink/20", value === t && "ring-[3px] ring-(--t-accent) ring-offset-2")}
          style={{ background: `linear-gradient(135deg, ${MEMO_TINTS[t].base} 50%, ${MEMO_TINTS[t].deep} 50%)` }}
        />
      ))}
    </div>
  );
}

/** 영수증형 · 티켓형 */
export function FormTabs({ value, onChange }: { value: SlipForm; onChange: (f: SlipForm) => void }) {
  return (
    <div role="radiogroup" aria-label="뽑는 모양" className="glass mx-auto flex w-fit p-1">
      {(Object.keys(FORMS) as SlipForm[]).map((f) => (
        <button key={f} role="radio" aria-checked={value === f} onClick={() => onChange(f)} className={cx("h-9 rounded-[3px] px-6 text-[14px] font-bold", value === f ? "bg-ink/10" : "text-sub")}>
          {FORMS[f]}
        </button>
      ))}
    </div>
  );
}
