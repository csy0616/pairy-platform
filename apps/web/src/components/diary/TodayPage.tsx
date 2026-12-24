"use client";

// 홈의 오늘 다이어리: 내가 고른 표지가 열리고 속지가 촤르륵 넘어가서 오늘 장이 펼쳐짐. 왼쪽 장에 날짜와 첫 줄, 오른쪽 장은 실제로 꾸민 그대로
//   종이 한 장은 네 조각을 이어 붙여서, 넘어가는 동안 진짜 종이처럼 휨

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { api } from "@/lib/api";
import { COVER_EDGE, coverUrl } from "@/lib/book";
import { useBook } from "@/lib/book-store";
import { trackName } from "@/lib/bgm";
import { kstDate, weekdayLabel } from "@/lib/date";
import { isBlank, photoIds } from "@/lib/diary";
import { useLoad } from "@/lib/hooks";
import { reducedMotion } from "@/lib/sfx";
import { Binding, CoverTitle } from "./Book";
import { MiniDay, readDay } from "./DiaryPaper";

const LEAVES = 7;
/** 처음에는 연달아, 끝으로 갈수록 천천히 */
const DELAY = Array.from({ length: LEAVES }, (_, i) => Math.round(520 + 620 * (i / (LEAVES - 1)) ** 1.6));

export function TodayPage({ name }: { name: string }) {
  const day = kstDate();
  const book = useBook();
  const box = useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = useState(false);
  const { data } = useLoad(async () => {
    const draft = readDay(await api.getDiary(day));
    return { draft, urls: await api.photoUrls(photoIds(draft)) };
  }, [day]);
  const ready = !!data;

  // 화면에 들어오면 펼침
  useEffect(() => {
    const el = box.current;
    if (!ready || !el) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        t = setTimeout(() => setOpen(true), reducedMotion() ? 0 : 260);
      },
      { threshold: 0.55 },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      clearTimeout(t);
      setOpen(false); // 다음에 홈에 오면 다시 펼침
    };
  }, [ready]);

  const draft = data?.draft;
  const blank = !draft || isBlank(draft);
  const say = draft?.note.trim() || (blank ? "오늘은 어떤 하루였나요?" : "오늘도 한 장을 채웠어요");
  const left = (
    <span className="hb-write">
      <span className="text-[13px] text-[#8a8088]">
        {Number(day.slice(5, 7))}월 {Number(day.slice(8))}일 {weekdayLabel(day)}요일
      </span>
      <span className="mt-2 line-clamp-4 text-[19px] leading-[1.42] font-bold tracking-[-0.03em] break-keep">{ready ? say : ""}</span>
      {!!draft?.bgm.length && <span className="mt-2 block truncate text-[12px] text-[#8a8088]">♪ {trackName(draft.bgm[0])}</span>}
      <span className="mt-auto inline-flex h-11 items-center self-start text-[15px] font-semibold underline decoration-[1.5px] underline-offset-[5px]">{blank ? "쓰러 가기" : "이어서 꾸미기"}</span>
    </span>
  );
  return (
    <Link ref={box} href="/binder/diary" aria-label={`오늘 다이어리, ${say}`} className="hb" data-perch="" data-open={open || undefined} style={{ "--edge": COVER_EDGE[book.cover] } as CSSProperties}>
      <span className="hb-in">
        <span className="hb-back" />
        <span className="hb-stack" />
        <span className="hb-page">{draft ? <MiniDay day={day} draft={draft} urls={data.urls} /> : null}</span>
        {DELAY.map((d, i) => (
          <Leaf key={i} delay={d} at={LEAVES - i} last={i === LEAVES - 1}>
            {i === LEAVES - 1 && left}
          </Leaf>
        ))}
        <span className="hb-cover">
          <span className="hb-front" style={{ backgroundImage: `url(${coverUrl(book.cover)})` }}>
            <CoverTitle name={`${name}의 다이어리`} year={day.slice(0, 4)} />
          </span>
          <span className="hb-inside" />
        </span>
        <span className="hb-rings">
          <Binding bind={book.bind} />
        </span>
      </span>
    </Link>
  );
}

function Leaf({ delay, at, last, children }: { delay: number; at: number; last: boolean; children: ReactNode }) {
  let strip: ReactNode = null;
  for (let k = 3; k >= 0; k--)
    strip = (
      <span className="hb-strip" data-first={k === 0 || undefined} style={{ "--k": k } as CSSProperties}>
        <i className="hb-paper" />
        <i className="hb-paper hb-rear" />
        {strip}
      </span>
    );
  return (
    <span className="hb-leaf" style={{ "--d": `${delay}ms`, "--z": `${at * 0.35}px` } as CSSProperties}>
      {strip}
      {last && <span className="hb-text">{children}</span>}
    </span>
  );
}
