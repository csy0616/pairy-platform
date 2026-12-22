"use client";

// 꾸미기: 배치 · 틀 · 배경 · 테이프

import { useEffect, useState } from "react";
import { newId } from "@/lib/booth/deco";
import { BOARD_ASPECT, FRAMES, FRAME_TRAY, LAYOUTS, PAPERS, TAPES, frameLabel, layoutItems, paperFocus, paperPhoto, type FrameId, type LayoutId, type Paper, type PaperId, type TapeId } from "@/lib/diary";
import { diaryImage, paperUrl } from "@/lib/diary-draw";
import type { Photo } from "@/lib/types";
import { Sheet, cx } from "@/components/ui";
import { TapeView } from "./DiaryBody";

const TABS = [["layout", "배치"], ["frame", "틀"], ["paper", "배경"], ["tape", "테이프"]] as const;
type Props = { open: boolean; paper: Paper; photos: Photo[]; onClose: () => void; onLayout: (id: LayoutId) => void; onFrame: (f: FrameId) => void; onPaper: (p: Paper) => void; onTape: (t: TapeId) => void };

export function DecorSheet(p: Props) {
  return (
    <Sheet open={p.open} onClose={p.onClose}>
      <Body {...p} />
    </Sheet>
  );
}

function Body({ paper, photos, onLayout, onFrame, onPaper, onTape }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("layout");
  const papers = (Object.keys(PAPERS) as PaperId[]).map((p) => ({ p: p as Paper, label: PAPERS[p].label as string }));
  const mine = photos.slice(0, 12).map((p) => ({ p: `photo:${p.id}` as Paper, label: `${p.people.map((x) => x.nickname).join(", ")} 사진을 배경으로` }));
  const urls = Object.fromEntries(photos.map((p) => [p.id, p.url]));
  const paperButton = ({ p, label }: { p: Paper; label: string }) => (
    <button key={p} aria-label={label} aria-pressed={paper === p} onClick={() => onPaper(p)} className="text-center text-[12px]">
      <span className={cx("block aspect-[3/4] rounded-[12px] bg-cover ring-1 ring-ink/10", paper === p && "ring-[3px] ring-(--t-accent)")} style={{ backgroundImage: `url("${paperUrl(p, urls)}")`, backgroundPosition: `50% ${paperFocus(p) * 100}%` }} />
      {!paperPhoto(p) && <span className={cx("mt-1 block truncate", paper === p ? "font-bold" : "text-sub")}>{label}</span>}
    </button>
  );
  return (
    <div className="pb-2">
      <div role="tablist" className="mx-auto mb-4 grid grid-cols-4 rounded-full bg-ink/6 p-1">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cx("h-9 rounded-full text-[14px] font-bold", tab === id ? "bg-white shadow-sm" : "text-sub")}>
            {label}
          </button>
        ))}
      </div>
      <div className="h-[46dvh] overflow-y-auto px-0.5">
        {tab === "layout" && (
          <div className="grid grid-cols-3 gap-x-3 gap-y-4">
            {Object.keys(LAYOUTS).map((l) => (
              <button key={l} onClick={() => onLayout(l)} className="text-center text-[13px] active:opacity-70">
                <LayoutThumb id={l} />
                <span className="mt-1.5 block">{LAYOUTS[l].label}</span>
              </button>
            ))}
          </div>
        )}
        {tab === "frame" &&
          FRAME_TRAY.map((g) => (
            <section key={g.label} className="mb-5">
              <h4 className="mb-2 text-[13px] font-bold text-sub">{g.label}</h4>
              <div className="grid grid-cols-4 gap-x-2 gap-y-3">
                {g.ids.map((f) => (
                  <button key={f} onClick={() => onFrame(f)} className="text-center text-[12px] active:opacity-70">
                    <span className="flex h-[86px] items-center justify-center rounded-[14px] bg-ink/5 p-2">
                      {f in FRAMES ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/frames/${f}.webp`} alt="" loading="lazy" className="max-h-full max-w-full drop-shadow-[0_2px_3px_rgb(30_22_30/0.25)]" style={{ aspectRatio: FRAMES[f].aspect }} />
                      ) : (
                        <span className={cx("block h-14 w-11 bg-[#cfc6cd] drop-shadow-[0_2px_3px_rgb(30_22_30/0.25)]", f === "photo" ? "rounded-[6px]" : "border-[3px] border-[#fff]")} />
                      )}
                    </span>
                    <span className="mt-1 block truncate">
                      {frameLabel(f)}
                      {f.endsWith("_w") && FRAMES[f.replace("_w", "_t")] && " 가로"}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        {tab === "paper" && (
          <>
            <div className="grid grid-cols-4 gap-x-2 gap-y-3">{papers.map(paperButton)}</div>
            {mine.length > 0 && (
              <>
                <h4 className="mt-5 mb-2 text-[13px] font-bold text-sub">내 사진</h4>
                <div className="grid grid-cols-4 gap-2 pb-1">{mine.map(paperButton)}</div>
              </>
            )}
          </>
        )}
        {tab === "tape" && (
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(TAPES) as TapeId[]).map((t) => (
              <button key={t} onClick={() => onTape(t)} className="flex h-[78px] flex-col items-center justify-center gap-2.5 rounded-[14px] bg-ink/5 text-[12px] active:opacity-70">
                <TapeView tape={t} width="84px" />
                {TAPES[t]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** 배치 미리보기: 실제로 놓이는 것과 똑같이 그림 */
function LayoutThumb({ id }: { id: LayoutId }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    diaryImage({ paper: LAYOUTS[id].paper, note: "", items: layoutItems(id, newId), strokes: [] }, {}, 320)
      .then((c) => alive && setSrc(c.toDataURL("image/jpeg", 0.88)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id]);
  return (
    <span className="block overflow-hidden rounded-[12px] bg-ink/5 ring-1 ring-ink/10" style={{ aspectRatio: BOARD_ASPECT }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" className="size-full" />}
    </span>
  );
}
