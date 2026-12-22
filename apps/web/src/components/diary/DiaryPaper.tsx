"use client";

// 하루 한 장: 위에 날짜, 가운데 붙이는 판, 아래에 한 줄 일기. 크기는 모두 종이 가로 기준(cqw)이라 모아보기의 작은 장도 똑같이 보임

import { memo, type ReactNode } from "react";
import { DIARY_NOTE_MAX } from "@pairy/shared";
import { weekdayLabel } from "@/lib/date";
import { BOARD_ASPECT, HEAD, NOTE, isPlain, paperFocus, readItem, slotColor, isPaper, type DiaryDraft, type Paper } from "@/lib/diary";
import { HAND, NOTE_LINE, NOTE_PX, paperUrl } from "@/lib/diary-draw";
import type { DiaryDay } from "@/lib/types";
import { DecoBoard } from "@/components/booth/DecoBoard";
import { cx } from "@/components/ui";
import { DiaryBody, diaryLabel } from "./DiaryBody";

type Props = { day: string; paper: Paper; urls: Record<string, string>; note: string; onNote?: (v: string) => void; children: ReactNode };

export function DiaryPaper({ day, paper, urls, note, onNote, children }: Props) {
  const band = !isPlain(paper) && "bg-[#fff]";
  const noteStyle = { fontFamily: HAND, fontSize: `${NOTE_PX * 100}cqw`, lineHeight: `${NOTE_LINE * 100}cqw` };
  return (
    <div className="dj-page">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={paperUrl(paper, urls)} alt="" draggable={false} className="absolute inset-0 size-full object-cover" style={{ objectPosition: `50% ${paperFocus(paper) * 100}%` }} />
      <header className={cx("relative flex items-center gap-[2.8cqw] px-[5cqw] pt-[1.5cqw]", band)} style={{ height: `${HEAD * 100}cqw` }}>
        <b className="text-[8.2cqw] leading-none font-extrabold tracking-tight tabular-nums">{Number(day.slice(8))}</b>
        <span className="leading-tight">
          <span className="block text-[3.2cqw] font-bold">{weekdayLabel(day)}요일</span>
          <span className="block text-[2.8cqw] text-[#8a8088] tabular-nums">{day.slice(0, 7).replace("-", ".")}</span>
        </span>
      </header>
      {children}
      <div className={cx("relative flex items-center justify-center px-[6cqw]", band)} style={{ height: `${NOTE * 100}cqw` }}>
        {onNote ? (
          <textarea
            aria-label="한 줄 일기"
            value={note}
            maxLength={DIARY_NOTE_MAX}
            rows={2}
            placeholder="오늘을 한 줄로 남겨 보세요"
            onChange={(e) => onNote(e.target.value.replaceAll("\n", " "))}
            className="block w-full resize-none overflow-hidden border-b border-dashed border-[#d8d0d6] bg-transparent text-center break-keep wrap-anywhere text-[#1f1a22] outline-none [field-sizing:content] placeholder:text-[#b5acb3] focus:border-solid focus:border-(--t-accent)"
            style={{ ...noteStyle, maxHeight: `${NOTE_LINE * 200}cqw` }}
          />
        ) : (
          <p className="w-full overflow-hidden text-center break-keep wrap-anywhere" style={{ ...noteStyle, maxHeight: `${NOTE_LINE * 200}cqw` }}>
            {note}
          </p>
        )}
      </div>
    </div>
  );
}

/** 저장된 것 -> 화면에서 쓰는 모양 */
export const readDay = (d: DiaryDay | null): DiaryDraft => ({
  paper: d && isPaper(d.paper) ? d.paper : "white",
  note: d?.note ?? "",
  items: (d?.items ?? []).map(readItem),
  strokes: (d?.strokes ?? []) as DiaryDraft["strokes"],
});

const none = () => {};
/** 보기만 하는 작은 장 (모아보기) */
export const MiniDay = memo(function MiniDay({ day, draft, urls }: { day: string; draft: DiaryDraft; urls: Record<string, string> }) {
  const slot = slotColor(draft.paper);
  return (
    <div inert className="pointer-events-none">
      <DiaryPaper day={day} paper={draft.paper} urls={urls} note={draft.note}>
        <DecoBoard items={draft.items} strokes={draft.strokes} aspect={BOARD_ASPECT} selected={null} onSelect={none} onMove={none} onRemove={none} render={(i) => <DiaryBody item={i} urls={urls} slot={slot} />} label={diaryLabel} />
      </DiaryPaper>
    </div>
  );
});
