"use client";

// 펼친 6공 바인더: 가운데 링, 오른쪽 인덱스 탭, 비닐 포켓. 넘기면 종이가 넘어감

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { vibrate } from "@/lib/device";
import { BINDER_COVERS, binderPages, spreadOf, type BinderCover, type BinderRow } from "@/lib/binder";
import { reducedMotion, sfx } from "@/lib/sfx";
import { stickerUrl } from "@/lib/stickers";
import { IconBack, IconChevron } from "./icons";
import { cx } from "./ui";

/** 비닐 포켓. fresh 면 카드가 날아와 위에서 쏙 들어감 */
function Pocket({ fresh: isNew, children }: { fresh: boolean; children?: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  const [landed, setLanded] = useState(false);
  const fresh = isNew && !landed; // 다 들어가면 평범한 카드로 (링 밑으로)
  useLayoutEffect(() => {
    const el = card.current;
    if (!fresh || !el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--dx", `${window.innerWidth / 2 - r.left - r.width / 2}px`);
    el.style.setProperty("--dy", `${window.innerHeight * 0.46 - r.top - r.height / 2}px`);
    const still = reducedMotion();
    const ts = [
      setTimeout(() => {
        if (!still) sfx.snap();
        vibrate(45);
      }, still ? 0 : 1170),
      setTimeout(() => setLanded(true), still ? 0 : 1700),
    ];
    return () => ts.forEach(clearTimeout);
  }, [fresh]);
  return (
    <div className="pocket">
      {children && (
        <div ref={card} className="pocket-card" data-new={fresh || undefined}>
          {children}
        </div>
      )}
      <span aria-hidden className="pocket-film" />
    </div>
  );
}

export type BinderItem = { id: string; wide: boolean; node: ReactNode };

export function BinderBook({ items, cover, fresh }: { items: BinderItem[]; cover: BinderCover; fresh: string | null }) {
  const pages = binderPages(items, (x) => x.wide);
  const spreads = pages.length / 2;
  const [at, setAt] = useState(() => (fresh ? spreadOf(pages, (x) => x.id === fresh) : 0));
  const [turn, setTurn] = useState<{ n: number; back: boolean } | null>(null);
  const touch = useRef<number | null>(null);
  const now = Math.min(at, spreads - 1);
  const charm = BINDER_COVERS[cover].charm;

  const go = (to: number) => {
    if (to < 0 || to >= spreads || to === now) return;
    setAt(to);
    setTurn((t) => ({ n: (t?.n ?? 0) + 1, back: to < now }));
    if (!reducedMotion()) sfx.page();
    vibrate(12);
  };

  const page = (rows: BinderRow<BinderItem>[], side: "left" | "right") => (
    <div className={cx("bk-page", side === "left" ? "bk-left" : "bk-right")}>
      {rows.map((r, i) => (
        <div key={i} className={cx("bk-row", r.wide && "bk-wide")}>
          {r.items.map((x, k) => (
            <Pocket key={x?.id ?? k} fresh={!!x && x.id === fresh}>
              {x?.node}
            </Pocket>
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <div>
      <div
        className="bk"
        data-cover={cover}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const d = e.changedTouches[0].clientX - (touch.current ?? 0);
          if (Math.abs(d) > 46) go(now + (d < 0 ? 1 : -1));
        }}
      >
        <span aria-hidden className="bk-stitch" />
        {/* 인덱스 탭: 있는 장만 눌리고 나머지는 장식 */}
        <div className="bk-tabs">
          {Array.from({ length: Math.max(8, Math.min(spreads, 12)) }, (_, i) =>
            i < spreads ? <button key={i} aria-label={`${i + 1}번째 장`} aria-current={i === now || undefined} onClick={() => go(i)} /> : <i key={i} aria-hidden />,
          )}
        </div>
        <div className="bk-spread">
          {page(pages[now * 2], "left")}
          {page(pages[now * 2 + 1], "right")}
          {turn && <span key={turn.n} aria-hidden className={cx("bk-leaf", turn.back && "bk-leaf-back")} />}
          <span aria-hidden className="bk-spine" />
          {[11, 21.5, 32, 68, 78.5, 89].map((top) => (
            <span key={top} aria-hidden className="bk-ring" style={{ top: `${top}%` }} />
          ))}
        </div>
        {charm && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stickerUrl(charm)} alt="" className="bk-charm" />
          </>
        )}
      </div>
      {spreads > 1 && (
        <div className="mt-3 flex items-center justify-center gap-4 text-[14px] font-bold tabular-nums">
          <button aria-label="앞 장" onClick={() => go(now - 1)} disabled={!now} className="flex size-11 items-center justify-center disabled:opacity-25">
            <IconBack size={22} />
          </button>
          {now + 1} / {spreads}
          <button aria-label="다음 장" onClick={() => go(now + 1)} disabled={now === spreads - 1} className="flex size-11 items-center justify-center disabled:opacity-25">
            <IconChevron size={22} />
          </button>
        </div>
      )}
    </div>
  );
}
