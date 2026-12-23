"use client";

// 두 쪽 펼쳐 보기: 왼쪽은 하루 전, 오른쪽은 고른 날

import { api } from "@/lib/api";
import type { BookPrefs } from "@/lib/book";
import { shiftDay, weekdayLabel } from "@/lib/date";
import { photoIds, type DiaryDraft } from "@/lib/diary";
import { useLoad } from "@/lib/hooks";
import { Book, Desk } from "./Book";
import { MiniDay, readDay } from "./DiaryPaper";

export type SpreadData = { left: DiaryDraft; urls: Record<string, string> };

export function Spread({ day, draft, urls, book, onOpen, onLoad }: { day: string; draft: DiaryDraft; urls: Record<string, string>; book: BookPrefs; onOpen: (day: string) => void; onLoad?: (d: SpreadData) => void }) {
  const before = shiftDay(day, -1);
  const { data } = useLoad(async () => {
    const left = readDay(await api.getDiary(before));
    const d = { left, urls: await api.photoUrls(photoIds(left)) };
    onLoad?.(d);
    return d;
  }, [before]);
  const side = (d: string, one: DiaryDraft, u: Record<string, string>) => (
    <button aria-label={`${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일 ${weekdayLabel(d)}요일 열기`} onClick={() => onOpen(d)} className="block h-full w-full text-left">
      <MiniDay day={d} draft={one} urls={u} spill />
    </button>
  );
  return (
    <Desk book={book} className="-mx-5 overflow-hidden px-4 py-9">
      <Book book={book} left={data ? side(before, data.left, data.urls) : <div className="dj-page" />}>
        {side(day, draft, urls)}
      </Book>
    </Desk>
  );
}
