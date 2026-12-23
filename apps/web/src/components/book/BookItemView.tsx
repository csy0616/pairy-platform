"use client";

import { isMemo, memoLabel, readMemo } from "@/lib/memo";
import { bookSlip, readForm, readTint } from "@/lib/receipt-draw";
import { isTone, useToned } from "@/lib/toned";
import { MemoView, SlipView } from "@/components/paper/PaperCanvas";
import { stickerLabel, stickerUrl } from "@/lib/stickers";
import type { BookContent, BookItem } from "@/lib/types";

/** 붙인 것 하나. 크기는 페이지 가로 기준(cqw) */
export function BookItemView({ item, day }: { item: BookItem; day: string }) {
  const w = `${item.size * 100}cqw`;
  const px = (r: number) => `${item.size * 100 * r}cqw`;
  switch (item.kind) {
    case "sticker":
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={stickerUrl(item.sticker)} alt="" draggable={false} style={{ width: w, maxWidth: "none" }} />;
    case "photo":
      return (
        <span className="block bg-[#fff] shadow-[0_4px_12px_-3px_rgb(0_0_0/0.35)]" style={{ width: w, padding: px(0.035) }}>
          {item.url && <Photo url={item.url} tone={item.tone} aspect={item.aspect} />}
        </span>
      );
    case "text":
      if (isMemo(item.style)) return <MemoView memo={readMemo({ ...item, style: item.style })} width={w} />;
      return (
        <span
          className="block text-center font-bold break-keep whitespace-pre-wrap text-[#1f1a22] shadow-[0_3px_9px_-3px_rgb(0_0_0/0.3)]"
          style={{ width: w, padding: `${px(0.09)} ${px(0.07)}`, fontSize: px(0.115), lineHeight: 1.4, background: item.color }}
        >
          {item.text}
          <span className="mt-1 block font-medium opacity-60" style={{ fontSize: px(0.075) }}>
            {item.author_name}
          </span>
        </span>
      );
    case "receipt":
      return <SlipView slip={bookSlip(item.receipt, day)} form={readForm(item.form)} tint={readTint(item.tint)} width={w} />;
  }
}

function Photo({ url, tone, aspect }: { url: string; tone?: string; aspect: number }) {
  const src = useToned(url, isTone(tone) ? tone : undefined);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src ?? url} alt="" draggable={false} className="block w-full object-cover" style={{ aspectRatio: aspect }} />;
}

export function bookItemLabel(i: BookContent & { author_name: string }) {
  const what = i.kind === "sticker" ? stickerLabel(i.sticker) : i.kind === "text" ? (isMemo(i.style) ? memoLabel(readMemo({ ...i, style: i.style })) : `메모 "${i.text}"`) : i.kind === "photo" ? "사진" : "영수증";
  return `${i.author_name}님이 붙인 ${what}`;
}
