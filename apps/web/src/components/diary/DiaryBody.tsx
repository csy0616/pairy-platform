"use client";

// 다이어리에 붙은 것 하나 (화면용). 사진은 <img> 를 그대로 써서 넘길 때 깜빡이지 않음

import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { memoLabel } from "@/lib/memo";
import { loadFonts } from "@/lib/memo-draw";
import { diarySlip, readForm, readTint } from "@/lib/receipt-draw";
import { useToned } from "@/lib/toned";
import { MemoView, SlipView } from "@/components/paper/PaperCanvas";
import { TAPES, TICKETS, TICKET_ASPECT, TAPE_H, frameLabel, frameOf, type DiaryItem, type PhotoItem, type ReceiptItem, type TapeId, type TicketItem } from "@/lib/diary";
import { HAND, captionSize, drawTicket, tapeUrl, ticketFont } from "@/lib/diary-draw";
import { DecoBody, decoLabel } from "@/components/booth/DecoBoard";
import { cx } from "@/components/ui";

const SHADOW = "drop-shadow(0 1px 1px rgb(30 22 30 / 0.16)) drop-shadow(0 4px 9px rgb(30 22 30 / 0.16))";

/** size = 틀 가로 (판 가로의 0~1). hint 면 빈칸에 + */
export function PhotoFrame({ item, urls, slot, size, hint = true }: { item: PhotoItem; urls: Record<string, string>; slot: string; size: number; hint?: boolean }) {
  const f = frameOf(item.frame, item.aspect);
  const width = `${size * 100}cqw`;
  const art = item.frame.includes("_");
  const pct = (v: number) => `${v * 100}%`;
  return (
    <span className={cx("relative block", item.frame === "print" && "bg-[#fff]")} style={{ width, aspectRatio: f.aspect, filter: SHADOW }}>
      {f.wins.map(([x, y, w, h], i) => {
        const p = item.photos[i];
        const url = p && urls[p.id];
        return (
          <span
            key={i}
            className="absolute flex items-center justify-center overflow-hidden"
            style={{
              left: pct(x), top: pct(y), width: pct(w), height: pct(h), background: slot,
              borderRadius: item.frame === "photo" ? `${size * 3.5}cqw` : undefined,
              clipPath: f.shape && `polygon(${f.shape.map(([a, b]) => `${a * 100}% ${b * 100}%`).join(",")})`,
            }}
          >
            {url ? (
              <ToneImg url={url} tone={item.tone} style={{ objectPosition: `${p.x * 100}% ${p.y * 100}%`, transform: `scale(${p.z})`, transformOrigin: `${p.x * 100}% ${p.y * 100}%` }} />
            ) : (
              hint && (
                <svg viewBox="0 0 24 24" aria-hidden className="w-[min(34%,9cqw)] fill-none stroke-[#a59ba3] stroke-[1.4] [stroke-linecap:round]">
                  <circle cx="12" cy="12" r="10.5" />
                  <path d="M12 7.5v9M7.5 12h9" />
                </svg>
              )
            )}
          </span>
        );
      })}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {art && <img src={`/frames/${item.frame}.webp`} alt="" draggable={false} className="absolute inset-0 size-full" />}
      {item.caption && f.caption && (
        <span className="absolute -translate-1/2 whitespace-nowrap" style={{ left: pct(f.caption[0]), top: pct(f.caption[1]), fontFamily: HAND, fontSize: `${captionSize(item.caption) * size * 100}cqw`, lineHeight: 1, color: item.frame.startsWith("black") ? "#fff" : "#2f282d" }}>
          {item.caption}
        </span>
      )}
    </span>
  );
}

function ToneImg({ url, tone, style }: { url: string; tone: PhotoItem["tone"]; style: CSSProperties }) {
  const src = useToned(url, tone);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src ?? url} alt="" draggable={false} className="size-full object-cover" style={style} />;
}

const SLIP_W = 760;
/** 영수증 · 티켓 */
export function Slip({ item, width }: { item: ReceiptItem | TicketItem; width: string }) {
  if (item.kind === "receipt") return <SlipView slip={diarySlip(item.receipt)} form={readForm(item.form)} tint={readTint(item.tint)} width={width} />;
  return <Ticket item={item} width={width} />;
}
function Ticket({ item, width }: { item: TicketItem; width: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const need = JSON.stringify([item.style, item.title, item.place, item.seat, item.day]);
  const latest = useRef(item);
  useLayoutEffect(() => {
    latest.current = item;
  });
  useEffect(() => {
    let alive = true;
    loadFonts().then(() => ticketFont([latest.current])).then(() => {
      const g = alive ? ref.current?.getContext("2d") : null;
      if (!g) return;
      g.clearRect(0, 0, SLIP_W, SLIP_W);
      drawTicket(g, latest.current, SLIP_W);
    });
    return () => {
      alive = false;
    };
  }, [need]);
  return <canvas ref={ref} width={SLIP_W} height={Math.round(SLIP_W / TICKET_ASPECT)} className="block max-w-none" style={{ width, aspectRatio: TICKET_ASPECT, filter: SHADOW }} />;
}

export const TapeView = ({ tape, width }: { tape: TapeId; width: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={tapeUrl(tape)} alt="" draggable={false} className="block max-w-none drop-shadow-[0_1px_1.5px_rgb(48_30_38/0.28)]" style={{ width, aspectRatio: 1 / TAPE_H }} />
);

/** fresh = 방금 붙인 것. 종류마다 다르게 들어옴 (영수증은 출력되고, 티켓은 날아와 꽂힘) */
export function DiaryBody({ item, urls, slot, fresh = false }: { item: DiaryItem; urls: Record<string, string>; slot: string; fresh?: boolean }) {
  const width = `${item.size * 100}cqw`;
  const body =
    item.kind === "photo" ? <PhotoFrame item={item} urls={urls} slot={slot} size={item.size} />
    : item.kind === "tape" ? <TapeView tape={item.tape} width={width} />
    : item.kind === "receipt" || item.kind === "ticket" ? <Slip item={item} width={width} />
    : item.kind === "memo" ? <MemoView memo={item} width={width} />
    : <DecoBody item={item} />;
  return <div className="dj-item" data-in={fresh ? item.kind : undefined}>{body}</div>;
}

export function diaryLabel(i: DiaryItem) {
  if (i.kind === "tape") return `${TAPES[i.tape]} 테이프`;
  if (i.kind === "receipt") return `${i.receipt.day} ${i.form === "ticket" ? "티켓" : "영수증"}`;
  if (i.kind === "ticket") return `${TICKETS[i.style].label} 티켓 ${i.title}`;
  if (i.kind === "memo") return memoLabel(i);
  if (i.kind !== "photo") return decoLabel(i);
  const empty = i.photos.filter((p) => !p).length;
  return `${frameLabel(i.frame)}${empty ? `, 빈칸 ${empty}개` : ""}${i.caption && ` "${i.caption}"`}`;
}
