"use client";

// 붙인 사진의 필터 고르기

import { useEffect, useState } from "react";
import { TONES, TONE_IDS, type ToneId } from "@/lib/booth/tone";
import { tonedUrl } from "@/lib/toned";
import { Button, Sheet, cx } from "@/components/ui";

type Props = { open: boolean; url: string | null; value: ToneId; onPick: (t: ToneId) => void; onClose: () => void; /** 이 장의 사진 모두에 */ onAll?: () => void };

export function ToneSheet(p: Props) {
  return (
    <Sheet open={p.open} onClose={p.onClose}>
      <h3 className="mb-3 text-[20px] font-bold">사진 필터</h3>
      {p.url && <ToneGrid url={p.url} value={p.value} onPick={p.onPick} />}
      <div className="mt-5 mb-2 flex gap-2">
        {p.onAll && (
          <Button variant="glass" className="flex-1" onClick={p.onAll}>
            모든 사진에
          </Button>
        )}
        <Button className="flex-1" onClick={p.onClose}>
          완료
        </Button>
      </div>
    </Sheet>
  );
}

/** 필터마다 지금 사진으로 만든 작은 그림 */
export function ToneGrid({ url, value, onPick }: { url: string; value: ToneId; onPick: (t: ToneId) => void }) {
  return (
    <div role="radiogroup" aria-label="사진 필터" className="grid grid-cols-4 gap-x-2 gap-y-2.5">
      {TONE_IDS.map((t) => (
        <button key={t} role="radio" aria-checked={value === t} onClick={() => onPick(t)} className={cx("text-center text-[12px]", value === t ? "font-bold" : "text-sub")}>
          <Thumb url={url} tone={t} on={value === t} />
          <span className="mt-1 block">{TONES[t].label}</span>
        </button>
      ))}
    </div>
  );
}

function Thumb({ url, tone, on }: { url: string; tone: ToneId; on: boolean }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    tonedUrl(url, tone, 220).then((s) => alive && setSrc(s)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [url, tone]);
  return (
    <span className={cx("block aspect-square overflow-hidden rounded-[3px] bg-ink/5", on && "ring-[3px] ring-(--t-accent)")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" className="size-full object-cover" />}
    </span>
  );
}
