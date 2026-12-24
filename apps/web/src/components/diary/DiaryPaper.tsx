"use client";

// 하루 한 장: 위에 날짜, 가운데 붙이는 판, 아래에 일기. 크기는 모두 종이 가로 기준(cqw)이라 모아보기의 작은 장도 똑같이 보임

import { memo, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { DIARY_NOTE_MAX } from "@pairy/shared";
import { weekdayLabel } from "@/lib/date";
import { BOARD_ASPECT, HEAD, NOTE, isPlain, paperFocus, readItem, slotColor, isPaper, type DiaryDraft, type Paper } from "@/lib/diary";
import { DIARY_FONT, fontInfo, isDecoFont, loadFont, type DecoFont } from "@/lib/booth/fonts";
import { readBgm, type Track } from "@/lib/bgm";
import { noteLook, paperUrl } from "@/lib/diary-draw";
import { BgmBar } from "./Bgm";
import type { DiaryDay } from "@/lib/types";
import { DecoBoard } from "@/components/booth/DecoBoard";
import { cx } from "@/components/ui";
import { DiaryBody, diaryLabel } from "./DiaryBody";

type Props = { day: string; paper: Paper; urls: Record<string, string>; note: string; font: DecoFont; bgm: Track[]; onNote?: (v: string) => void; /** BGM 칸을 눌렀을 때 */ onBgm?: () => void; now?: number; playing?: boolean; children: ReactNode; /** 종이 밖으로 나간 스티커도 보이게 */ spill?: boolean };

export function DiaryPaper({ day, paper, urls, note, font, bgm, onNote, onBgm, now = 0, playing = false, children, spill = false }: Props) {
  const band = !isPlain(paper) && "bg-[#fff]";
  const look = noteLook(note, font);
  const noteStyle = { fontFamily: fontInfo(font).css, fontWeight: fontInfo(font).weight, fontSize: `${look.px * 100}cqw`, lineHeight: `${look.line * 100}cqw`, textAlign: look.align };
  useEffect(() => void loadFont(font), [font]);
  const box = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || CSS.supports("field-sizing", "content")) return;
    el.style.height = "auto"; // 글에 맞춰 늘어나지 않는 브라우저
    el.style.height = `${el.scrollHeight}px`;
  }, [note, font]);
  return (
    <div className={cx("dj-page", spill && "overflow-visible!")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={paperUrl(paper, urls)} alt="" draggable={false} className="absolute inset-0 size-full rounded-[inherit] object-cover" style={{ objectPosition: `50% ${paperFocus(paper) * 100}%` }} />
      <header className={cx("relative flex items-center gap-[2.8cqw] pr-[5cqw] pl-[8.5cqw] pt-[1.5cqw]", band)} style={{ height: `${HEAD * 100}cqw` }}>
        <b className="text-[8.2cqw] leading-none font-extrabold tracking-tight tabular-nums">{Number(day.slice(8))}</b>
        <span className="leading-tight">
          <span className="block text-[3.2cqw] font-bold">{weekdayLabel(day)}요일</span>
          <span className="block text-[2.8cqw] text-[#8a8088] tabular-nums">{day.slice(0, 7).replace("-", ".")}</span>
        </span>
        <BgmBar bgm={bgm} now={now} playing={playing} onClick={onBgm} />
      </header>
      {children}
      <div className={cx("relative flex items-center justify-center px-[6cqw] py-[3cqw]", band)} style={{ minHeight: `${NOTE * 100}cqw` }}>
        {onNote ? (
          <textarea
            ref={box}
            aria-label="일기"
            value={note}
            maxLength={DIARY_NOTE_MAX}
            rows={1}
            placeholder="오늘은 어떤 하루였나요?"
            onChange={(e) => onNote(e.target.value)}
            className="block w-full resize-none overflow-hidden border-b border-dashed border-[#d8d0d6] bg-transparent break-keep wrap-anywhere text-[#1f1a22] outline-none [field-sizing:content] placeholder:text-[#b5acb3] focus:border-solid focus:border-(--t-accent)"
            style={noteStyle}
          />
        ) : (
          <p className="w-full overflow-hidden break-keep whitespace-pre-wrap wrap-anywhere" style={{ ...noteStyle, maxHeight: `${look.line * 200}cqw` }}>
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
  font: isDecoFont(d?.font) ? d.font : DIARY_FONT,
  bgm: readBgm(d?.bgm),
});

const none = () => {};
/** 보기만 하는 작은 장 (모아보기) */
export const MiniDay = memo(function MiniDay({ day, draft, urls, spill = false }: { day: string; draft: DiaryDraft; urls: Record<string, string>; spill?: boolean }) {
  const slot = slotColor(draft.paper);
  return (
    <div inert className="pointer-events-none">
      <DiaryPaper day={day} paper={draft.paper} urls={urls} note={draft.note} font={draft.font} bgm={draft.bgm} spill={spill}>
        <DecoBoard spill={spill} items={draft.items} strokes={draft.strokes} aspect={BOARD_ASPECT} selected={null} onSelect={none} onMove={none} onRemove={none} render={(i) => <DiaryBody item={i} urls={urls} slot={slot} />} label={diaryLabel} />
      </DiaryPaper>
    </div>
  );
});
