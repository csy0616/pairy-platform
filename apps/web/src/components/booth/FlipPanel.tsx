"use client";

// 사진 좌우 반전: 컷을 누르면 그 컷만 뒤집힘

import { useEffect, useState } from "react";
import { cx } from "@/components/ui";
import { IconMirror } from "@/components/icons";

export function FlipPanel({ cuts, aspect, flips, busy, onChange }: { cuts: Blob[]; aspect: number; flips: boolean[]; busy: boolean; onChange: (flips: boolean[]) => void }) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const list = cuts.map((c) => URL.createObjectURL(c));
    const t = setTimeout(() => setUrls(list), 0);
    return () => {
      clearTimeout(t);
      list.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [cuts]);
  const all = cuts.every((_, i) => flips[i]);
  return (
    <div>
      {cuts.length > 1 && (
        <button aria-pressed={all} disabled={busy} onClick={() => onChange(cuts.map(() => !all))} className={cx("key-sm mb-3 flex h-11 w-full items-center justify-center gap-2 text-[14px] font-semibold", all ? "grad-primary key-down" : "key")}>
          <IconMirror size={15} /> 모두 좌우 반전
        </button>
      )}
      <div className={cx("grid gap-2", cuts.length === 1 ? "mx-auto max-w-[150px]" : aspect > 1 ? "grid-cols-2" : cuts.length > 4 ? "grid-cols-3" : "grid-cols-4")}>
        {cuts.map((_, i) => (
          <button key={i} aria-pressed={!!flips[i]} aria-label={`${i + 1}번 컷 좌우 반전`} disabled={busy} onClick={() => onChange(cuts.map((_, k) => (k === i ? !flips[k] : !!flips[k])))} className="text-center text-[12px]">
            <span className={cx("tile block bg-[#ddd] bg-cover bg-center", flips[i] && "is-on")} style={{ aspectRatio: aspect, ...(urls[i] && { backgroundImage: `url(${urls[i]})` }) }} />
            <span className={cx("mt-1.5 flex items-center justify-center gap-1", flips[i] ? "font-bold" : "text-sub")}>
              <IconMirror size={12} /> {flips[i] ? "반전됨" : "반전"}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
