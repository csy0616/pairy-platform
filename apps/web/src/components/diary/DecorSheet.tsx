"use client";

// 꾸미기 서랍의 배치 · 틀 · 배경 · 테이프

import { useEffect, useRef, useState, type ReactNode } from "react";
import { errorMessage } from "@/lib/errors";
import { resizeFile } from "@/lib/image";
import { uploadPhoto } from "@/lib/upload";
import { BINDS, COVERS, DESKS, coverUrl, deskUrl, type BindId, type CoverId, type DeskId } from "@/lib/book";
import { setBook, useBook } from "@/lib/book-store";
import { newId } from "@/lib/booth/deco";
import { BOARD_ASPECT, FRAMES, FRAME_TRAY, LAYOUTS, LAYOUT_IDS, PAPERS, SET_IDS, TAPES, frameLabel, layoutItems, paperFocus, paperPhoto, type FrameId, type LayoutId, type Paper, type PaperId, type TapeId } from "@/lib/diary";
import { diaryImage, paperUrl } from "@/lib/diary-draw";
import type { Photo } from "@/lib/types";
import { Button, cx, useToast } from "@/components/ui";
import { IconImage } from "@/components/icons";
import { TapeView } from "./DiaryBody";

export type DecorTab = "layout" | "frame" | "paper" | "tape" | "book";
type Props = { tab: DecorTab; paper: Paper; photos: Photo[]; onLayout: (id: LayoutId) => void; onFrame: (f: FrameId) => void; onPaper: (p: Paper) => void; /** 갤러리에서 고른 사진을 속지로 */ onPaperPhoto: (p: Photo) => void; onTape: (t: TapeId) => void; /** 표지를 바꾸면 한 번 열어 보여 줌 */ onCover: () => void };

export function DecorTray({ tab, paper, photos, onLayout, onFrame, onPaper, onPaperPhoto, onTape, onCover }: Props) {
  const book = useBook();
  const toast = useToast();
  const gallery = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const fromGallery = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      onPaperPhoto(await uploadPhoto(await resizeFile(f, 1800)));
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const papers = (Object.keys(PAPERS) as PaperId[]).map((p) => ({ p: p as Paper, label: PAPERS[p].label as string }));
  const mine = [...photos.filter((p) => p.id === paperPhoto(paper)), ...photos.filter((p) => p.id !== paperPhoto(paper))].slice(0, 8).map((p) => ({ p: `photo:${p.id}` as Paper, label: `${p.people.map((x) => x.nickname).join(", ")} 사진을 배경으로` }));
  const urls = Object.fromEntries(photos.map((p) => [p.id, p.url]));
  const paperButton = ({ p, label }: { p: Paper; label: string }) => (
    <button key={p} aria-label={label} aria-pressed={paper === p} onClick={() => onPaper(p)} className="text-center text-[12px]">
      <span className={cx("tile block aspect-[3/4] bg-cover", paper === p && "is-on")} style={{ backgroundImage: `url("${paperUrl(p, urls)}")`, backgroundPosition: `50% ${paperFocus(p) * 100}%` }} />
      {!paperPhoto(p) && <span className={cx("mt-1 block truncate", paper === p ? "font-bold" : "text-sub")}>{label}</span>}
    </button>
  );
  return (
    <>
        {tab === "layout" && (
          <>
            <div className="grid grid-cols-3 gap-x-3 gap-y-4">{SET_IDS.map((l) => <LayoutButton key={l} id={l} onPick={onLayout} />)}</div>
            <h4 className="mt-6 mb-2 text-[13px] font-bold text-sub">사진만 배치하기</h4>
            <div className="grid grid-cols-3 gap-x-3 gap-y-4">{LAYOUT_IDS.map((l) => <LayoutButton key={l} id={l} onPick={onLayout} />)}</div>
          </>
        )}
        {tab === "book" && (
          <div className="space-y-5">
            <section>
              <h4 className="mb-2 text-[13px] font-bold text-sub">책상</h4>
              <div role="radiogroup" aria-label="책상" className="grid grid-cols-5 gap-x-2 gap-y-3">
                {(Object.keys(DESKS) as DeskId[]).map((d) => (
                  <Pick key={d} on={book.desk === d} label={DESKS[d]} onClick={() => setBook({ desk: d })}>
                    <span className="block aspect-square bg-cover bg-center" style={{ backgroundImage: `url(${deskUrl(d)})` }} />
                  </Pick>
                ))}
              </div>
            </section>
            <section>
              <h4 className="mb-2 text-[13px] font-bold text-sub">표지</h4>
              <div role="radiogroup" aria-label="표지" className="grid grid-cols-5 gap-x-2 gap-y-3">
                {(Object.keys(COVERS) as CoverId[]).map((c) => (
                  <Pick
                    key={c}
                    on={book.cover === c}
                    label={COVERS[c]}
                    onClick={() => {
                      setBook({ cover: c });
                      onCover();
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={coverUrl(c)} alt="" loading="lazy" className="block w-full" style={{ aspectRatio: 900 / 1360 }} />
                  </Pick>
                ))}
              </div>
            </section>
            <section>
              <h4 className="mb-2 text-[13px] font-bold text-sub">제본</h4>
              <div role="radiogroup" aria-label="제본" className="grid grid-cols-3 gap-2">
                {(Object.keys(BINDS) as BindId[]).map((b) => (
                  <button key={b} role="radio" aria-checked={book.bind === b} onClick={() => setBook({ bind: b })} className={cx("key-sm h-11 text-[14px] font-semibold", book.bind === b ? "key key-on key-down" : "key")}>
                    {BINDS[b]}
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
        {tab === "frame" &&
          FRAME_TRAY.map((g) => (
            <section key={g.label} className="mb-5">
              <h4 className="mb-2 text-[13px] font-bold text-sub">{g.label}</h4>
              <div className="grid grid-cols-4 gap-x-2 gap-y-3">
                {g.ids.map((f) => (
                  <button key={f} onClick={() => onFrame(f)} className="text-center text-[12px] active:opacity-70">
                    <span className="flex h-[86px] items-center justify-center rounded-[4px] bg-ink/5 p-2">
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
            <Button size="md" variant="glass" className="mb-3 w-full" onClick={() => gallery.current?.click()} loading={busy}>
              <IconImage size={19.5} /> 내 갤러리에서 고르기
            </Button>
            <input
              ref={gallery}
              type="file"
              accept="image/*"
              aria-label="속지로 쓸 사진"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                fromGallery(f);
              }}
            />
            {mine.length > 0 && (
              <>
                <h4 className="mb-2 text-[13px] font-bold text-sub">내 사진</h4>
                <div className="mb-5 grid grid-cols-4 gap-2 pb-1">{mine.map(paperButton)}</div>
              </>
            )}
            <div className="grid grid-cols-4 gap-x-2 gap-y-3">{papers.map(paperButton)}</div>
          </>
        )}
        {tab === "tape" && (
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(TAPES) as TapeId[]).map((t) => (
              <button key={t} onClick={() => onTape(t)} className="flex h-[78px] flex-col items-center justify-center gap-2.5 rounded-[4px] bg-ink/5 text-[12px] active:opacity-70">
                <TapeView tape={t} width="84px" />
                {TAPES[t]}
              </button>
            ))}
          </div>
        )}
    </>
  );
}

const LayoutButton = ({ id, onPick }: { id: LayoutId; onPick: (id: LayoutId) => void }) => (
  <button onClick={() => onPick(id)} className="text-center text-[13px] active:opacity-70">
    <LayoutThumb id={id} />
    <span className="mt-1.5 block">{LAYOUTS[id].label}</span>
  </button>
);
const Pick = ({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children: ReactNode }) => (
  <button role="radio" aria-checked={on} onClick={onClick} className="text-center text-[11.5px]">
    <span className={cx("tile block overflow-hidden", on && "is-on")}>{children}</span>
    <span className={cx("mt-1 block truncate", on ? "font-bold" : "text-sub")}>{label}</span>
  </button>
);

/** 배치 미리보기: 실제로 놓이는 것과 똑같이 그림 */
function LayoutThumb({ id }: { id: LayoutId }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    diaryImage({ paper: LAYOUTS[id].paper, note: "", items: layoutItems(id, newId), strokes: [], font: "pen", bgm: [] }, {}, 320)
      .then((c) => alive && setSrc(c.toDataURL("image/jpeg", 0.88)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id]);
  return (
    <span className="block overflow-hidden rounded-[4px] bg-ink/5 ring-1 ring-ink/10" style={{ aspectRatio: BOARD_ASPECT }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" className="size-full" />}
    </span>
  );
}
