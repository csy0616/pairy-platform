"use client";

// 책상 위에 펼친 다이어리: 표지 가장자리 · 옆 장 · 제본. 처음 열 때는 표지가 열리는 장면
//   크기는 모두 쪽 가로(--pw) 기준

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { COVER_EDGE, coverUrl, deskUrl, type BindId, type BookPrefs } from "@/lib/book";
import { BIND_W, drawBinding } from "@/lib/book-draw";
import { vibrate } from "@/lib/device";
import { reducedMotion, sfx } from "@/lib/sfx";
import { cx } from "@/components/ui";

/** 책상. 화면 너비를 꽉 채움 */
export function Desk({ book, className, children }: { book: BookPrefs; className?: string; children: ReactNode }) {
  return (
    <div className={cx("desk", className)} style={{ backgroundImage: `url(${deskUrl(book.desk)})` }}>
      {children}
    </div>
  );
}

/** 책등의 링 · 스프링 · 실. 쪽 높이가 바뀌면(긴 일기) 다시 그림 */
export function Binding({ bind }: { bind: BindId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const draw = () => {
      const k = Math.min(3, window.devicePixelRatio || 1);
      const [w, h] = [Math.round(c.offsetWidth * k), Math.round(c.offsetHeight * k)];
      if (!w || !h) return;
      c.width = w;
      c.height = h;
      drawBinding(c.getContext("2d")!, w, h, bind);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(c);
    return () => ro.disconnect();
  }, [bind]);
  return <canvas ref={ref} aria-hidden className="book-bind" />;
}

/** 한 쪽(오른쪽)만 크게. 왼쪽은 옆 장이 조금 보임. left 를 주면 두 쪽을 나란히 */
export function Book({ book, left, children, opening = false, title, onOpened }: { book: BookPrefs; left?: ReactNode; children: ReactNode; /** 표지부터 열기 */ opening?: boolean; title?: { name: string; year: string }; onOpened?: () => void }) {
  return (
    <div className="book" data-two={left ? "" : undefined} data-opening={opening || undefined} style={{ "--edge": COVER_EDGE[book.cover], "--bw": BIND_W } as CSSProperties}>
      <span aria-hidden className="book-board" />
      {left ? <div className="book-left">{left}</div> : <span aria-hidden className="book-peek" />}
      <div className="book-right">{children}</div>
      <Binding bind={book.bind} />
      {opening && title && <Cover book={book} title={title} onDone={() => onOpened?.()} />}
    </div>
  );
}

/** 닫힌 표지가 왼쪽으로 넘어감. 누르면 바로 */
function Cover({ book, title, onDone }: { book: BookPrefs; title: { name: string; year: string }; onDone: () => void }) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (reducedMotion()) return done.current();
    let alive = true;
    const img = new Image();
    img.src = coverUrl(book.cover);
    const go = () => alive && setReady(true);
    img.decode().then(go, go);
    const t = setTimeout(go, 1200);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [book.cover]);
  useEffect(() => {
    if (!ready) return;
    const ts = [
      setTimeout(() => {
        sfx.page();
        vibrate(15);
      }, 760),
      setTimeout(() => done.current(), 1900),
    ];
    return () => ts.forEach(clearTimeout);
  }, [ready]);
  return (
    <button aria-label="바로 펼치기" className="book-cover" data-go={ready || undefined} onClick={() => done.current()}>
      <span className="book-face" style={{ backgroundImage: `url(${coverUrl(book.cover)})` }}>
        <CoverTitle {...title} />
      </span>
      <span className="book-face book-inside" />
    </button>
  );
}
/** 표지 이름표 */
export const CoverTitle = ({ name, year }: { name: string; year: string }) => (
  <span className="book-title">
    <i>Diary</i>
    <b>{name}</b>
    <small>{year}</small>
  </span>
);
