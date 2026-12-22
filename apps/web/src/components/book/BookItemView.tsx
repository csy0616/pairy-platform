"use client";

import { n } from "@/lib/format";
import { stickerLabel, stickerUrl } from "@/lib/stickers";
import type { BookContent, BookItem } from "@/lib/types";

export const NOTE_COLORS = ["#FFF3B0", "#FFD9EA", "#D7F3E8", "#DCE8FF", "#FFFFFF"];

/** 붙인 것 하나. 크기는 페이지 가로 기준(cqw) */
export function BookItemView({ item }: { item: BookItem }) {
  const w = `${item.size * 100}cqw`;
  const px = (r: number) => `${item.size * 100 * r}cqw`;
  switch (item.kind) {
    case "sticker":
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={stickerUrl(item.sticker)} alt="" draggable={false} style={{ width: w, maxWidth: "none" }} />;
    case "photo":
      return (
        <span className="block bg-[#fff] shadow-[0_4px_12px_-3px_rgb(0_0_0/0.35)]" style={{ width: w, padding: px(0.035) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {item.url && <img src={item.url} alt="" draggable={false} className="block w-full" style={{ aspectRatio: item.aspect }} />}
        </span>
      );
    case "text":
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
    case "receipt": {
      const r = item.receipt;
      return (
        <span className="receipt-paper block font-semibold text-[#2a2350] drop-shadow-[0_3px_6px_rgb(0_0_0/0.25)]" style={{ width: w, padding: `${px(0.08)} ${px(0.08)} ${px(0.14)}`, fontSize: px(0.08), lineHeight: 1.6 }}>
          <span className="block text-center font-extrabold" style={{ fontSize: px(0.12) }}>
            갓생 영수증
          </span>
          <span className="my-[4%] block border-t border-dashed border-[#c9c4d4]" />
          {[
            ["걸음", `${n(r.steps)}보`],
            ["거리", `${r.km}km`],
            ["합계", `${n(r.points)}P`],
          ].map(([k, v]) => (
            <span key={k} className="flex justify-between">
              <span>{k}</span>
              <span className="tabular-nums">{v}</span>
            </span>
          ))}
          <span className="mt-[4%] block text-center opacity-70">— {r.nickname} —</span>
        </span>
      );
    }
  }
}

export function bookItemLabel(i: BookContent & { author_name: string }) {
  const what = i.kind === "sticker" ? stickerLabel(i.sticker) : i.kind === "text" ? `메모 "${i.text}"` : i.kind === "photo" ? "사진" : "영수증";
  return `${i.author_name}님이 붙인 ${what}`;
}
