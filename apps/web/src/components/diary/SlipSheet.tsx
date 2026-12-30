"use client";

// 그날의 영수증 · 티켓 만들기

import { useState } from "react";
import { api } from "@/lib/api";
import { dayLabel, kstDate } from "@/lib/date";
import { TICKETS, dayReceipt, type ReceiptItem, type TicketItem, type TicketStyle } from "@/lib/diary";
import { useLoad } from "@/lib/hooks";
import type { Photo } from "@/lib/types";
import { Button, Sheet, Spinner, cx } from "@/components/ui";
import { Slip } from "./DiaryBody";

type Props = { open: boolean; day: string; photos: Photo[]; /** 고치는 중인 티켓 */ ticket: TicketItem | null; onClose: () => void; onSlip: (i: ReceiptItem | TicketItem) => void; onPhoto: (p: Photo) => void };

export function SlipSheet(p: Props) {
  return (
    <Sheet open={p.open} onClose={p.onClose}>
      <Body {...p} />
    </Sheet>
  );
}

function Body({ day, photos, ticket, onSlip, onPhoto }: Props) {
  const [tab, setTab] = useState<"receipt" | "ticket">(ticket ? "ticket" : "receipt");
  return (
    <div className="pb-2">
      {!ticket && (
        <div role="tablist" className="mx-auto mb-4 flex w-fit rounded-full bg-ink/6 p-1">
          {([["receipt", "영수증"], ["ticket", "티켓"]] as const).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cx("h-9 rounded-full px-6 text-[14px] font-bold", tab === id ? "bg-white shadow-sm" : "text-sub")}>
              {label}
            </button>
          ))}
        </div>
      )}
      {tab === "receipt" ? <ReceiptTab day={day} photos={photos} onSlip={onSlip} onPhoto={onPhoto} /> : <TicketTab day={day} first={ticket} onSlip={onSlip} />}
    </div>
  );
}

function ReceiptTab({ day, photos, onSlip, onPhoto }: Pick<Props, "day" | "photos" | "onSlip" | "onPhoto">) {
  const { data, error } = useLoad(() => api.getDayReceipt(day), [day]);
  const item = data && dayReceipt(data);
  const deco = photos.filter((p) => p.kind === "receipt" && kstDate(new Date(p.created_at)) === day);
  return (
    <>
      <div className="flex min-h-[270px] items-center justify-center rounded-[18px] bg-ink/5 py-5">{item ? <Slip item={item} width="138px" /> : error ? <p className="text-[14px] text-sub">{error}</p> : <Spinner />}</div>
      <p className="mt-3 text-center text-[13px] text-sub">{dayLabel(day)}의 걸음과 만남이 담긴 영수증이에요</p>
      <Button className="mt-4" disabled={!item} onClick={() => item && onSlip(item)}>
        출력해서 붙이기
      </Button>
      {deco.length > 0 && (
        <>
          <h4 className="mt-5 mb-2 text-[13px] font-bold text-sub">내가 꾸민 영수증</h4>
          <div className="flex gap-2 overflow-x-auto">
            {deco.map((p) => (
              <button key={p.id} aria-label="꾸민 영수증 붙이기" onClick={() => onPhoto(p)} className="h-28 shrink-0 overflow-hidden rounded-[8px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" className="h-full" style={{ aspectRatio: p.width / p.height }} />
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function TicketTab({ day, first, onSlip }: { day: string; first: TicketItem | null; onSlip: Props["onSlip"] }) {
  const [t, setT] = useState<TicketItem>(first ?? { kind: "ticket", style: "movie", title: "", place: "", seat: "", day });
  const field = "h-12 w-full min-w-0 rounded-[14px] bg-ink/5 px-4 text-[16px] outline-none focus:ring-2 focus:ring-(--t-accent)";
  return (
    <>
      <div className="flex justify-center rounded-[18px] bg-ink/5 px-4 py-6">
        <Slip item={t} width="290px" />
      </div>
      <div role="radiogroup" aria-label="티켓 종류" className="mt-4 grid grid-cols-5 gap-1.5">
        {(Object.keys(TICKETS) as TicketStyle[]).map((s) => (
          <button key={s} role="radio" aria-checked={t.style === s} onClick={() => setT({ ...t, style: s })} className={cx("flex h-11 items-center justify-center gap-1.5 rounded-[13px] text-[14px]", t.style === s ? "bg-ink/10 font-bold" : "text-sub")}>
            <i aria-hidden className="size-2.5 rounded-full" style={{ background: TICKETS[s].color }} />
            {TICKETS[s].label}
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-2">
        <input aria-label="제목" placeholder="제목 (영화 · 공연 · 여행지)" maxLength={24} value={t.title} onChange={(e) => setT({ ...t, title: e.target.value })} className={field} />
        <div className="grid grid-cols-[1fr_7.5rem] gap-2">
          <input aria-label="장소" placeholder="장소" maxLength={24} value={t.place} onChange={(e) => setT({ ...t, place: e.target.value })} className={field} />
          <input aria-label="좌석" placeholder="좌석" maxLength={8} value={t.seat} onChange={(e) => setT({ ...t, seat: e.target.value })} className={field} />
        </div>
      </div>
      <Button className="mt-4" disabled={!t.title.trim()} onClick={() => onSlip({ ...t, title: t.title.trim(), place: t.place.trim(), seat: t.seat.trim() })}>
        {first ? "고치기" : "티켓 붙이기"}
      </Button>
    </>
  );
}
