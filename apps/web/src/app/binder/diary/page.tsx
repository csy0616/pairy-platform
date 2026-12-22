"use client";

// 다이어리: 하루 한 장. 나만 보고, 바꾸면 저절로 저장됨
//   /binder/diary                오늘. 마지막으로 연 날이 지났으면 그날에서 오늘까지 종이가 넘어감
//   /binder/diary?d=2026-12-20   그날
//   /binder/diary?photo=<id>     이 사진을 오늘 장에 붙이고 시작

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { clamp, loadDecoFonts, newId, type DecoItem } from "@/lib/booth/deco";
import type { InkId } from "@/lib/booth/ink";
import { kstDate, shiftDay, weekdayLabel } from "@/lib/date";
import { vibrate } from "@/lib/device";
import {
  BOARD_ASPECT, FRAMES, LAYOUTS, emptyFrame, fillPhotos, flipped, frameOf, isBlank, isFree, isPlain, layoutItems, photoIds, putPhoto, shot, slotAt, slotColor,
  type DiaryDraft, type DiaryItem, type FrameId, type LayoutId, type PhotoItem, type ReceiptItem, type TapeId, type TicketItem,
} from "@/lib/diary";
import { diaryImage } from "@/lib/diary-draw";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { canvasBlob } from "@/lib/image";
import { reducedMotion, sfx } from "@/lib/sfx";
import { useSwipe } from "@/lib/swipe";
import { stickerSize } from "@/lib/stickers";
import type { Photo } from "@/lib/types";
import { ConfirmSheet, ErrorState, Loading, Sheet, Spinner, TopBar, cx, useToast } from "@/components/ui";
import { IconBack, IconChevron, IconCheck, IconImage, IconPalette, IconReceipt, Sparkle } from "@/components/icons";
import { DecoBoard } from "@/components/booth/DecoBoard";
import { ColorDots, DEFAULT_PEN, InkPicker, StickerDrawer, TextTool, type PenState } from "@/components/booth/DecoTools";
import { DockTool as Tool } from "@/components/diary/DockTool";
import { DecorSheet } from "@/components/diary/DecorSheet";
import { DiaryBody, diaryLabel } from "@/components/diary/DiaryBody";
import { DiaryGallery } from "@/components/diary/DiaryGallery";
import { DiaryPaper, readDay } from "@/components/diary/DiaryPaper";
import { PageFlip } from "@/components/diary/PageFlip";
import { CropSheet, PhotoPicker } from "@/components/diary/PhotoSheets";
import { SlipSheet } from "@/components/diary/SlipSheet";
import { WeekStrip } from "@/components/diary/WeekStrip";

const LAST = "pairy-diary-last"; // 마지막으로 연 날 (이 기기에만)
const lastOpened = () => {
  try {
    return localStorage.getItem(LAST);
  } catch {
    return null;
  }
};
const validDay = (d: string | null): d is string => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && d <= kstDate();

function Loader() {
  const sp = useSearchParams();
  const want = sp.get("d");
  const adding = sp.get("photo");
  const { data, error, loading, reload } = useLoad(async () => {
    const today = kstDate();
    const target = validDay(want) ? want : today;
    const last = lastOpened();
    // 며칠 만에 열었으면 그날 종이에서 시작해서 오늘까지 넘김
    const start = !validDay(want) && !adding && validDay(last) && last < today ? last : target;
    const [day, days, photos] = await Promise.all([api.getDiary(start), api.listDiary(), api.listPhotos()]);
    const draft = readDay(day);
    const known: Record<string, string> = Object.fromEntries(photos.map((p) => [p.id, p.url]));
    const urls = { ...known, ...(await api.photoUrls(photoIds(draft).filter((id) => !known[id]))) };
    return { start, target, days, draft, urls, photos: photos.filter((p) => p.kind !== "diary"), adding: photos.find((p) => p.id === adding) ?? null };
  }, [want, adding]);
  if (error && !loading) return <ErrorState message={error} onRetry={() => reload()} />;
  if (!data) return <Loading />;
  return <Diary {...data} />;
}

type Props = { start: string; target: string; days: string[]; draft: DiaryDraft; urls: Record<string, string>; photos: Photo[]; adding: Photo | null };
type SheetName = null | "photo" | "slip" | "sticker" | "text" | "decor" | "crop" | "caption";
type Slot = { id: string; slot: number };

/** 새로 붙이는 자리: 가운데에서 조금씩 비켜서 */
const spot = (n: number) => ({ x: 0.5 + ((n % 3) - 1) * 0.1, y: 0.46 + ((n % 4) - 1.5) * 0.07, rotation: 0 });
/** 틀 없는 사진 하나. 종이 밖으로 나가지 않는 크기로 */
const freePhoto = (p: Photo, n: number, big: boolean): DiaryItem => {
  const aspect = clamp(p.width / p.height, 0.3, 2.4);
  const max = big ? 0.86 : 0.46;
  return { id: newId(), kind: "photo", frame: "photo", photos: [shot(p.id)], aspect, caption: "", ...(big ? { x: 0.5, y: 0.5, rotation: 0 } : spot(n)), size: Math.min(max, (max * aspect) / BOARD_ASPECT) };
};
/** 고른 사진들을 붙인 결과: 빈칸 먼저, 비어 있는 장이면 장수에 맞는 배치로 */
function withPhotos(items: DiaryItem[], list: Photo[]): DiaryItem[] {
  if (!items.some((i) => i.kind === "photo")) {
    if (list.length === 1) return [freePhoto(list[0], 0, true), ...items];
    const layout = { 2: "two", 3: "three" }[list.length] ?? "four";
    items = [...layoutItems(layout, newId), ...items];
  }
  const { items: next, left } = fillPhotos(items, list.map((p) => p.id));
  return [...next, ...left.map((id, i) => freePhoto(list.find((p) => p.id === id)!, next.length + i, false))];
}

function Diary({ start, target, days: written, draft: first, urls: known, photos: album, adding }: Props) {
  const toast = useToast();
  const router = useRouter();
  const today = kstDate();
  const [view, setView] = useState<"day" | "all">("day");
  const [day, setDay] = useState(start);
  const [draft, setDraft] = useState<DiaryDraft>(() => (adding ? { ...first, items: withPhotos(first.items, [adding]) } : first));
  const [days, setDays] = useState(written);
  const [urls, setUrls] = useState(known);
  const [photos, setPhotos] = useState(album);
  const [past, setPast] = useState<DiaryDraft[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetName>(null);
  const [slot, setSlot] = useState<Slot | null>(null); // 사진을 넣을 칸
  const [pen, setPen] = useState<PenState | null>(null);
  const [busy, setBusy] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => void loadDecoFonts(), []); // 한 줄 일기 손글씨

  // ---------- 저장: 손을 멈추고 0.8초 뒤, 다른 날로 가기 전, 화면을 나갈 때 ----------
  const latest = useRef({ day, draft });
  const dirty = useRef(!!adding);
  const flush = useCallback(async () => {
    if (!dirty.current) return true;
    dirty.current = false;
    const { day, draft } = latest.current;
    try {
      const blank = isBlank(draft);
      if (blank) await api.deleteDiary(day); // 빈 장은 남기지 않음
      else await api.saveDiary({ day, ...draft });
      setDays((l) => (blank ? l.filter((d) => d !== day) : l.includes(day) ? l : [...l, day].sort()));
      return true;
    } catch (e) {
      dirty.current = true;
      toast(errorMessage(e));
      return false;
    }
  }, [toast]);
  useEffect(() => {
    latest.current = { day, draft };
    if (!dirty.current) return;
    const t = setTimeout(flush, 800);
    return () => clearTimeout(t);
  }, [day, draft, flush]);
  useEffect(() => {
    const hide = () => void (document.visibilityState === "hidden" && flush());
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      flush();
    };
  }, [flush]);

  const update = (make: (d: DiaryDraft) => DiaryDraft) => {
    dirty.current = true;
    setDraft(make);
  };
  /** 되돌릴 수 있게 바꾸기 (끌어서 옮기기 · 글 쓰는 중은 빼고) */
  const edit = (next: Partial<DiaryDraft>) => {
    setPast((p) => [...p.slice(-29), draft]);
    update((d) => ({ ...d, ...next }));
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setPast(past.slice(0, -1));
    update(() => last);
    setSelected(null);
  };

  // ---------- 날짜 ----------
  const moving = useRef(false);
  const go = useCallback(
    async (to: string) => {
      if (moving.current || to > kstDate() || to === latest.current.day) return setView("day");
      moving.current = true;
      setSelected(null);
      setFresh(null);
      setPen(null);
      try {
        if (!(await flush())) return void (moving.current = false);
        const next = readDay(await api.getDiary(to));
        const more = await api.photoUrls(photoIds(next));
        setUrls((u) => ({ ...more, ...u }));
        setView("day");
        setPast([]);
        setDraft(next);
        setDay(to);
        window.history.replaceState(null, "", to === kstDate() ? "/binder/diary" : `/binder/diary?d=${to}`);
      } catch (e) {
        moving.current = false;
        toast(errorMessage(e));
      }
    },
    [flush, toast],
  );
  useEffect(() => {
    try {
      localStorage.setItem(LAST, day);
    } catch {}
  }, [day]);
  useEffect(() => {
    if (adding) window.history.replaceState(null, "", "/binder/diary"); // 새로고침했을 때 또 붙지 않게
    if (start === target) return;
    const t = setTimeout(() => go(target), 700);
    return () => clearTimeout(t);
  }, [adding, start, target, go]);
  // 켜 둔 채로 자정이 지나면 새 날로
  useEffect(() => {
    const t = setInterval(() => {
      const now = kstDate();
      if (now > today && latest.current.day === today) go(now);
    }, 20000);
    return () => clearInterval(t);
  }, [today, go]);

  // ---------- 붙이기 ----------
  const now = draft.items.find((i) => i.id === selected) ?? null;
  const photo = now?.kind === "photo" ? now : null;
  const at = slot && photo && slot.id === photo.id ? Math.min(slot.slot, photo.photos.length - 1) : 0;
  const filled = photo?.photos[at] ?? null;

  const add = (item: DiaryItem, sound = true) => {
    edit({ items: [...draft.items, item] });
    setSelected(item.id);
    setFresh(item.id);
    setSheet(null);
    if (sound && !reducedMotion()) sfx.snap();
    vibrate(12);
  };
  const swap = (id: string, p: object) => edit({ items: draft.items.map((i) => (i.id === id ? ({ ...i, ...p } as DiaryItem) : i)) });
  const restack = (item: DiaryItem, front: boolean) => {
    const rest = draft.items.filter((i) => i !== item);
    edit({ items: front ? [...rest, item] : [item, ...rest] });
  };
  const remove = (id: string) => {
    edit({ items: draft.items.filter((i) => i.id !== id) });
    setSelected(null);
  };

  /** 눌렀을 때: 빈칸이면 바로 사진 고르기, 고른 사진을 한 번 더 누르면 맞추기 */
  const tap = (item: DiaryItem, p: { x: number; y: number } | null, again: boolean) => {
    if (item.kind === "ticket" && again) return setSheet("slip");
    if (item.kind !== "photo") return;
    const k = p ? slotAt(frameOf(item.frame, item.aspect), p.x, p.y) : Math.max(0, item.photos.indexOf(null));
    setSlot({ id: item.id, slot: k });
    if (!item.photos[k]) setSheet("photo");
    else if (again) setSheet("crop");
  };
  const picked = (list: Photo[]) => {
    setSheet(null);
    setUrls((u) => ({ ...u, ...Object.fromEntries(list.map((p) => [p.id, p.url])) }));
    setPhotos((l) => [...list.filter((p) => !l.some((x) => x.id === p.id)), ...l]);
    if (slot) edit({ items: putPhoto(draft.items, slot, list[0].id) });
    else {
      edit({ items: withPhotos(draft.items, list) });
      setSelected(null);
    }
    if (!reducedMotion()) sfx.snap();
    vibrate(12);
  };
  const slip = (item: ReceiptItem | TicketItem) => {
    if (now?.kind === "ticket") {
      swap(now.id, item);
      return setSheet(null);
    }
    const receipt = item.kind === "receipt";
    add({ id: newId(), ...item, ...(receipt ? { x: 0.72, y: 0.38, size: 0.36, rotation: 3 } : { x: 0.5, y: 0.8, size: 0.74, rotation: 357 }) }, false);
    if (reducedMotion()) return;
    if (receipt) sfx.printer(1.15);
    setTimeout(() => {
      sfx.snap();
      vibrate(30);
    }, receipt ? 1250 : 430);
  };
  const layout = (id: LayoutId) => {
    const kept = draft.items.flatMap((i) => (i.kind === "photo" ? i.photos.filter((p) => p !== null) : [])).map((p) => p.id);
    const { items, left } = fillPhotos(layoutItems(id, newId), kept); // 붙여 둔 사진은 새 배치로 옮겨 담음
    if (left.length) toast(`칸이 모자라 사진 ${left.length}장은 뺐어요. 되돌리기로 돌아올 수 있어요`);
    edit({ paper: LAYOUTS[id].paper, items: [...items, ...draft.items.filter((i) => i.kind !== "photo")] });
    setSelected(null);
    setSheet(null);
  };
  const frame = (f: FrameId) => {
    const size = { strip_t: 0.3, console_w: 0.86, web_s: 0.72, heart_s: 0.6, corsage_t: 0.46 }[f] ?? (f.endsWith("_w") ? 0.54 : 0.46);
    const item = emptyFrame(f, { ...spot(draft.items.length), size }, newId(), 0.8);
    add(item);
    setSlot({ id: item.id, slot: 0 });
  };

  const exportImage = async () => {
    setBusy(true);
    try {
      await flush();
      const c = await diaryImage(draft, urls, 1200, day);
      const p = await api.savePhoto({ blob: await canvasBlob(c, "image/jpeg", 0.92), kind: "diary", width: c.width, height: c.height });
      router.push(`/photo/${p.id}?new=1`);
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };

  const openPhotos = (s: Slot | null) => {
    setSlot(s);
    setSheet("photo");
  };
  const swipe = useSwipe(!pen && !selected, (dir) => go(shiftDay(day, dir)));
  const bare = !draft.items.length && !draft.strokes.length;
  return (
    <main
      className="overflow-x-clip px-5 pb-32"
      onPointerDown={(e) => {
        // 종이 밖을 누르면 고른 것을 놓음
        if (!(e.target as Element).closest(".dj-page, .dj-dock, [role=dialog], button")) setSelected(null);
      }}
    >
      <TopBar
        back="/home"
        className="relative -mx-5"
        title={
          <span role="tablist" className="pointer-events-auto mx-auto flex w-fit rounded-full bg-ink/6 p-0.5 text-[14px]">
            {([["day", "하루"], ["all", "모아보기"]] as const).map(([id, label]) => (
              <button key={id} role="tab" aria-selected={view === id} onClick={() => (id === "all" ? flush().then(() => setView("all")) : setView("day"))} className={cx("h-8 rounded-full px-4 font-bold", view === id ? "bg-white shadow-sm" : "text-sub")}>
                {label}
              </button>
            ))}
          </span>
        }
        right={
          view === "day" && (
            <button onClick={exportImage} disabled={busy || isBlank(draft)} className="flex h-10 min-w-14 items-center justify-center text-[14px] font-bold text-violet disabled:opacity-30">
              {busy ? <Spinner /> : "이미지로"}
            </button>
          )
        }
      />
      {view === "all" ? (
        <DiaryGallery days={days} onOpen={go} />
      ) : (
        <>
          <WeekStrip day={day} today={today} days={days} onGo={go} />
          <div {...swipe} className="mx-auto mt-3 w-full touch-pan-y" style={{ maxWidth: "min(100%, 62dvh)" }}>
            <PageFlip day={day} onDone={() => (moving.current = false)}>
              <DiaryPaper
                day={day}
                paper={draft.paper}
                urls={urls}
                note={draft.note}
                onNote={(note) => update((d) => ({ ...d, note }))}
              >
                <DecoBoard
                  snap
                  items={draft.items}
                  strokes={draft.strokes}
                  aspect={BOARD_ASPECT}
                  selected={selected}
                  onSelect={setSelected}
                  onTap={tap}
                  onMove={(id, p) => update((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }))}
                  onRemove={remove}
                  render={(i) => <DiaryBody item={i} urls={urls} slot={slotColor(draft.paper)} fresh={i.id === fresh} />}
                  label={diaryLabel}
                  pen={pen && { ...pen, onStroke: (s) => edit({ strokes: [...draft.strokes, { ...s, points: s.points.map(([x, y]): [number, number] => [Number(x.toFixed(4)), Number(y.toFixed(4))]) }] }) }}
                  background={
                    bare &&
                    !pen && (
                      <button onPointerDown={(e) => e.stopPropagation()} onClick={() => openPhotos(null)} className="absolute inset-[7%] flex flex-col items-center justify-center gap-2 rounded-[5cqw] border-2 border-dashed border-[#d5ccd3] text-[4cqw] font-semibold text-[#8a8088]" style={{ background: isPlain(draft.paper) ? undefined : "rgb(255 255 255 / 0.85)" }}>
                        <IconImage size={30} />
                        사진 넣기
                      </button>
                    )
                  }
                />
              </DiaryPaper>
            </PageFlip>
          </div>

          <div className="mt-4 flex h-9 items-center justify-center gap-1 text-[13px] font-semibold">
            <button aria-label="앞 날" onClick={() => go(shiftDay(day, -1))} className="flex h-9 items-center gap-1 px-3">
              <IconBack size={16} /> {weekdayLabel(shiftDay(day, -1))}
            </button>
            <button onClick={undo} disabled={!past.length} className="h-9 px-3 disabled:opacity-30">
              되돌리기
            </button>
            <button onClick={() => setClearing(true)} disabled={isBlank(draft)} className="h-9 px-3 disabled:opacity-30">
              비우기
            </button>
            <button aria-label="다음 날" disabled={day >= today} onClick={() => go(shiftDay(day, 1))} className="flex h-9 items-center gap-1 px-3 disabled:opacity-30">
              {weekdayLabel(shiftDay(day, 1))} <IconChevron size={16} />
            </button>
          </div>

          {pen ? (
            <PenPanel pen={pen} setPen={setPen} onUndo={draft.strokes.length ? () => edit({ strokes: draft.strokes.slice(0, -1) }) : null} />
          ) : (
            <div className="dj-dock">
              <div role="toolbar" aria-label={now ? "고른 것 바꾸기" : "붙이기"}>
                {photo && <Tool icon={<IconImage size={22} />} label={filled ? "사진 바꾸기" : "사진 넣기"} onClick={() => openPhotos({ id: photo.id, slot: at })} />}
                {photo && filled && <Tool icon={<IconCrop />} label="맞추기" onClick={() => setSheet("crop")} />}
                {photo && FRAMES[photo.frame]?.caption && <Tool icon={<b className="text-[17px] leading-[22px]">가</b>} label="글" onClick={() => setSheet("caption")} />}
                {photo && flipped(photo.frame) && <Tool icon={<IconTurn />} label="가로세로" onClick={() => swap(photo.id, { frame: flipped(photo.frame), size: Math.min(0.9, photo.size * (photo.frame.endsWith("_w") ? 0.8 : 1.25)) })} />}
                {now?.kind === "ticket" && <Tool icon={<b className="text-[17px] leading-[22px]">가</b>} label="고치기" onClick={() => setSheet("slip")} />}
                {now ? (
                  <>
                    <Tool icon={<IconLayer up />} label="맨 앞" onClick={() => restack(now, true)} />
                    <Tool icon={<IconLayer />} label="맨 뒤" onClick={() => restack(now, false)} />
                    <Tool icon={<IconCheck size={22} />} label="완료" onClick={() => setSelected(null)} />
                  </>
                ) : (
                  <>
                    <Tool icon={<IconImage size={22} />} label="사진" onClick={() => openPhotos(null)} />
                    <Tool icon={<IconReceipt size={22} />} label="영수증·티켓" onClick={() => setSheet("slip")} />
                    <Tool icon={<Sparkle size={20} className="fill-current" />} label="스티커" onClick={() => setSheet("sticker")} />
                    <Tool icon={<b className="text-[17px] leading-[22px]">가</b>} label="글씨" onClick={() => setSheet("text")} />
                    <Tool icon={<IconPen />} label="펜" onClick={() => setPen({ ...DEFAULT_PEN, ink: "plain" as InkId, color: "#1F1A22", width: 0.006 })} />
                    <Tool icon={<IconPalette size={22} />} label="꾸미기" onClick={() => setSheet("decor")} />
                  </>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <PhotoPicker open={sheet === "photo"} day={day} photos={photos} multi={!slot} onClose={() => setSheet(null)} onPick={picked} />
      {sheet === "crop" && photo && filled && urls[filled.id] && (
        <CropSheet
          item={photo}
          slot={at}
          url={urls[filled.id]}
          slotColor={slotColor(draft.paper)}
          onClose={() => setSheet(null)}
          onDone={({ shot: s, aspect }) => {
            swap(photo.id, { photos: photo.photos.map((p, i) => (i === at ? s : p)), ...(isFree(photo.frame) && { aspect }) } satisfies Partial<PhotoItem>);
            setSheet(null);
          }}
        />
      )}
      <Sheet open={sheet === "caption" && !!photo} onClose={() => setSheet(null)}>
        <h3 className="mb-3 text-[20px] font-bold">사진 아래 글</h3>
        <input autoFocus aria-label="사진 아래 글" value={photo?.caption ?? ""} maxLength={20} placeholder="20자까지" onChange={(e) => photo && update((d) => ({ ...d, items: d.items.map((i) => (i.id === photo.id ? ({ ...i, caption: e.target.value } as DiaryItem) : i)) }))} onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && setSheet(null)} className="mb-4 h-12 w-full rounded-full bg-ink/5 px-5 text-[16px] outline-none focus:ring-2 focus:ring-(--t-accent)" />
      </Sheet>
      <SlipSheet open={sheet === "slip"} day={day} photos={photos} ticket={now?.kind === "ticket" ? now : null} onClose={() => setSheet(null)} onSlip={slip} onPhoto={(p) => add(freePhoto(p, draft.items.length, false))} />
      <DecorSheet open={sheet === "decor"} paper={draft.paper} photos={photos} onClose={() => setSheet(null)} onLayout={layout} onFrame={frame} onPaper={(paper) => edit({ paper })} onTape={(tape: TapeId) => add({ id: newId(), kind: "tape", tape, x: 0.5, y: 0.14 + (draft.items.length % 5) * 0.08, size: 0.28, rotation: 352 })} />
      <Sheet open={sheet === "sticker"} onClose={() => setSheet(null)}>
        <h3 className="mb-3 text-[20px] font-bold">스티커</h3>
        <div className="pb-4">
          <StickerDrawer onPick={(sticker) => add({ id: newId(), kind: "sticker", sticker, ...spot(draft.items.length), size: stickerSize(sticker) })} />
        </div>
      </Sheet>
      <Sheet open={sheet === "text"} onClose={() => setSheet(null)}>
        <h3 className="mb-3 text-[20px] font-bold">글씨</h3>
        <div className="pb-4">
          <TextTool
            plain
            phrases={[kstDate(new Date(`${day}T12:00:00+09:00`)).slice(2).replaceAll("-", ".")]}
            onAdd={(text, color, font, ink) => add({ id: newId(), kind: "text", text, color, font, ink, x: 0.5, y: 0.86, rotation: 0, size: Math.min(0.1, 0.85 / Array.from(text).reduce((w, ch) => w + (/[ -~]/.test(ch) ? 0.48 : 0.9), 0)) } as DiaryItem & DecoItem)}
          />
        </div>
      </Sheet>
      <ConfirmSheet
        open={clearing}
        title="이 날을 비울까요?"
        desc="붙인 것과 쓴 것이 모두 없어져요. 앨범의 사진은 그대로 있어요."
        confirmLabel="비우기"
        danger
        onConfirm={() => {
          edit({ items: [], strokes: [], note: "", paper: "white" });
          setSelected(null);
          setClearing(false);
        }}
        onClose={() => setClearing(false)}
      />
    </main>
  );
}

function PenPanel({ pen, setPen, onUndo }: { pen: PenState; setPen: (p: PenState | null) => void; onUndo: (() => void) | null }) {
  return (
    <div className="pb-safe fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] space-y-3 rounded-t-[26px] sheet-panel px-5 pt-4 shadow-[0_-10px_30px_-12px_rgb(30_22_30/0.3)]">
      <div className="flex items-center gap-2">
        <h3 className="flex-1 text-[16px] font-bold">종이에 바로 그려 보세요</h3>
        <button onClick={() => onUndo?.()} disabled={!onUndo} className="h-9 rounded-full bg-ink/6 px-3.5 text-[13px] font-bold disabled:opacity-35">
          한 획 지우기
        </button>
        <button onClick={() => setPen(null)} className="grad-primary h-9 rounded-full px-4 text-[13px] font-bold">
          완료
        </button>
      </div>
      <InkPicker value={pen.ink} color={pen.color} onChange={(ink) => setPen({ ...pen, ink })} />
      <ColorDots value={pen.color} onChange={(color) => setPen({ ...pen, color })} />
      <input aria-label="펜 굵기" type="range" min={0.003} max={0.026} step={0.001} value={pen.width} onChange={(e) => setPen({ ...pen, width: Number(e.target.value) })} className="mb-3 block h-8 w-full accent-(--t-accent)" />
    </div>
  );
}

const svg = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const IconCrop = () => (
  <svg {...svg}>
    <path d="M7 2.5V17h14.5M2.5 7H17v14.5" />
  </svg>
);
const IconTurn = () => (
  <svg {...svg}>
    <rect x="3" y="11" width="11" height="9" rx="1.5" />
    <path d="M9 7.5V5.5A1.5 1.5 0 0 1 10.5 4H19a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 1-1.5 1.5h-1.5" />
  </svg>
);
const IconLayer = ({ up = false }) => (
  <svg {...svg}>
    <rect x="3.5" y="3.5" width="11" height="11" rx="2" fill={up ? "currentColor" : "none"} />
    <path d={up ? "M17.5 9.5h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-1" : "M17.5 9.5h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-1z"} fill={up ? "none" : "currentColor"} />
  </svg>
);
const IconPen = () => (
  <svg {...svg}>
    <path d="M4 20l1.2-4.6L16.6 4a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8zM14.5 6.1l3.4 3.4" />
  </svg>
);

export default function DiaryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Loader />
    </Suspense>
  );
}
