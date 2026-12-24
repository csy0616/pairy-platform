"use client";

// 다이어리: 하루 한 장. 나만 보고, 바꾸면 저절로 저장됨
//   /binder/diary                오늘. 마지막으로 연 날이 지났으면 그날에서 오늘까지 종이가 넘어감
//   /binder/diary?d=2026-12-20   그날
//   /binder/diary?photo=<id>     이 사진을 오늘 장에 붙이고 시작

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { deskUrl } from "@/lib/book";
import { bookImage } from "@/lib/book-draw";
import { playBgm, relistBgm, toggleBgm, usePlaying } from "@/lib/bgm-store";
import { useBook } from "@/lib/book-store";
import { DIARY_FONT, actOn, clamp, fitText, layText, loadDecoFonts, newId, type DecoItem } from "@/lib/booth/deco";
import { sayDeco } from "@/lib/booth/deco-say";
import type { InkId } from "@/lib/booth/ink";
import { kstDate, shiftDay, weekdayLabel } from "@/lib/date";
import { vibrate } from "@/lib/device";
import {
  BOARD_ASPECT,
  FRAMES,
  PAGE_ASPECT,
  LAYOUTS,
  emptyFrame,
  fillPhotos,
  flipped,
  frameOf,
  isBlank,
  isFree,
 
  layoutItems,
  photoIds,
  putPhoto,
  shot,
  slotAt,
  slotColor,
  type DiaryDraft,
  type DiaryItem,
  type FrameId,
  type LayoutId,
  type PhotoItem,
  type ReceiptItem,
  type TapeId,
  type TicketItem,
} from "@/lib/diary";
import { toneOf } from "@/lib/booth/tone";
import { diaryImage } from "@/lib/diary-draw";
import { errorMessage } from "@/lib/errors";
import { useHistory } from "@/lib/history";
import { useLoad } from "@/lib/hooks";
import { canvasBlob } from "@/lib/image";
import { reducedMotion } from "@/lib/sfx";
import { useSwipe } from "@/lib/swipe";
import { stickerSize } from "@/lib/stickers";
import type { Photo } from "@/lib/types";
import { ErrorState, Loading, Sheet, Spinner, cx, useToast } from "@/components/ui";
import { IconBack, IconChevron, IconImage, IconPalette } from "@/components/icons";
import { DecoBoard } from "@/components/booth/DecoBoard";
import { DEFAULT_PEN, DoodleTool, PenTool, StickerDrawer, TextTool, Tray, type PenState } from "@/components/booth/DecoTools";
import { Machine } from "@/components/booth/Machine";
import { SectionTabs } from "@/components/SectionTabs";
import { Book, Desk } from "@/components/diary/Book";
import { Spread, type SpreadData } from "@/components/diary/Spread";
import { DecorTray, type DecorTab } from "@/components/diary/DecorSheet";
import { DiaryBody, diaryLabel } from "@/components/diary/DiaryBody";
import { DiaryGallery } from "@/components/diary/DiaryGallery";
import { DiaryPaper, readDay } from "@/components/diary/DiaryPaper";
import { PageFlip } from "@/components/diary/PageFlip";
import { CropSheet, PhotoTray } from "@/components/diary/PhotoSheets";
import { SlipSheet } from "@/components/diary/SlipSheet";
import { BgmSheet } from "@/components/diary/Bgm";
import { FontSheet } from "@/components/diary/FontSheet";
import { ClearSheet } from "@/components/paper/ClearSheet";
import { MemoSheet } from "@/components/paper/MemoSheet";
import { ToneGrid } from "@/components/paper/ToneSheet";
import { memoSize } from "@/lib/memo";
import { WeekStrip } from "@/components/diary/WeekStrip";

const LAST = "pairy-diary-last"; // 마지막으로 연 날 (이 기기에만)
const OPENED = "pairy-diary-opened"; // 이번에 앱을 켜고 표지를 열었는지
const firstOpen = () => {
  try {
    return !sessionStorage.getItem(OPENED);
  } catch {
    return false;
  }
};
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
    const [day, days, photos, me] = await Promise.all([api.getDiary(start), api.listDiary(), api.listPhotos(), api.getMe()]);
    const draft = readDay(day);
    const known: Record<string, string> = Object.fromEntries(photos.map((p) => [p.id, p.url]));
    const urls = { ...known, ...(await api.photoUrls(photoIds(draft).filter((id) => !known[id]))) };
    return { name: me.nickname, start, target, days, draft, urls, photos: photos.filter((p) => p.kind !== "diary"), adding: photos.find((p) => p.id === adding) ?? null };
  }, [want, adding]);
  if (error && !loading) return <ErrorState message={error} onRetry={() => reload()} />;
  if (!data) return <Loading />;
  return <Diary {...data} />;
}

type Props = { name: string; start: string; target: string; days: string[]; draft: DiaryDraft; urls: Record<string, string>; photos: Photo[]; adding: Photo | null };
type SheetName = null | "slip" | "crop" | "caption" | "memo" | "bgm" | "font";
type ToolId = "item" | "photo" | "sticker" | "text" | "doodle" | "pen" | DecorTab;
const DIARY_PEN: PenState = { ...DEFAULT_PEN, ink: "plain" as InkId, color: "#1F1A22", width: 0.006 };
type Slot = { id: string; slot: number };
const sayDay = (a: DiaryDraft, b: DiaryDraft) => (a.paper !== b.paper ? (a.items === b.items ? "속지 바꾸기" : "템플릿") : (sayDeco(a, b) ?? "꾸미기"));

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
  const { items: next, left } = fillPhotos(
    items,
    list.map((p) => p.id),
  );
  return [
    ...next,
    ...left.map((id, i) =>
      freePhoto(
        list.find((p) => p.id === id)!,
        next.length + i,
        false,
      ),
    ),
  ];
}

function Diary({ name, start, target, days: written, draft: first, urls: known, photos: album, adding }: Props) {
  const toast = useToast();
  const router = useRouter();
  const today = kstDate();
  const [view, setView] = useState<"day" | "two" | "all">("day");
  const [day, setDay] = useState(start);
  const [draft, setDraft] = useState<DiaryDraft>(() => (adding ? { ...first, items: withPhotos(first.items, [adding]) } : first));
  const [days, setDays] = useState(written);
  const [urls, setUrls] = useState(known);
  const [photos, setPhotos] = useState(album);
  const [selected, setSelected] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetName>(null);
  const [slot, setSlot] = useState<Slot | null>(null); // 사진을 넣을 칸
  const [editing, setEditing] = useState(!!adding);
  const [tool, setTool] = useState<ToolId>("photo");
  const [pen, setPen] = useState(DIARY_PEN);
  const book = useBook();
  const [opening, setOpening] = useState(() => !adding && firstOpen()); // 표지가 열리는 중
  const opened = useCallback(() => {
    setOpening(false);
    try {
      sessionStorage.setItem(OPENED, "1");
    } catch {}
  }, []);
  const [spread, setSpread] = useState<SpreadData | null>(null);
  const [saving, setSaving] = useState(false); // 이미지로 만들 모양 고르기
  const [busy, setBusy] = useState(false);
  const [clearing, setClearing] = useState(false);
  const heard = usePlaying();
  const mine = heard?.day === day ? heard : null; // 이 날의 BGM 을 듣는 중. 다른 날 것을 듣고 있으면 그대로 두고, 눌러야 바뀜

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
      if (blank)
        await api.deleteDiary(day); // 빈 장은 남기지 않음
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
  const history = useHistory(draft, (t) => {
    update(() => t);
    setSelected(null);
  }, sayDay);
  /** 되돌릴 수 있게 바꾸기. key 가 같은 일이 이어지면 한 단계 */
  const edit = (next: Partial<DiaryDraft>, key?: string) => {
    history.push(key);
    update((d) => ({ ...d, ...next }));
  };

  // ---------- 꾸미기 시작과 끝. 폰의 뒤로 가기를 눌러도 다이어리를 나가지 않고 꾸미기만 끝남 ----------
  const startEdit = (t: ToolId) => {
    setTool(t);
    setSlot(null);
    setEditing(true);
  };
  const finish = () => {
    setEditing(false);
    setSelected(null);
    flush();
  };

  // ---------- 날짜 ----------
  const moving = useRef(false);
  const resetHistory = useRef(history.reset);
  useEffect(() => {
    resetHistory.current = history.reset;
  });
  const go = useCallback(
    async (to: string) => {
      if (moving.current || to > kstDate() || to === latest.current.day) return setView("day");
      moving.current = true;
      setSelected(null);
      setFresh(null);
      try {
        if (!(await flush())) return void (moving.current = false);
        const next = readDay(await api.getDiary(to));
        const more = await api.photoUrls(photoIds(next));
        setUrls((u) => ({ ...more, ...u }));
        setView("day");
        resetHistory.current();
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
    if (start === target || opening) return; // 표지가 다 열린 다음에 넘김
    const t = setTimeout(() => go(target), 700);
    return () => clearTimeout(t);
  }, [adding, start, target, go, opening]);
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

  const add = (item: DiaryItem) => {
    edit({ items: [...draft.items, item] });
    setSelected(item.id);
    setFresh(item.id);
    setSheet(null);
    vibrate(12);
  };
  const swap = (id: string, p: object) => edit({ items: draft.items.map((i) => (i.id === id ? ({ ...i, ...p } as DiaryItem) : i)) });
  /** 고르면 그것에 맞는 서랍이 열림 */
  const select = (id: string | null) => {
    setSelected(id);
    const it = draft.items.find((i) => i.id === id);
    if (it && OWN.has(it.kind)) setTool("item");
    else if (tool === "item") setTool("photo");
  };
  const pickTool = (t: ToolId) => {
    setTool(t);
    if (t === "photo") setSlot(null);
    if (t !== "item") setSelected(null);
  };
  /** 눌렀을 때: 빈칸이면 바로 사진 고르기, 고른 사진을 한 번 더 누르면 맞추기 */
  const tap = (item: DiaryItem, p: { x: number; y: number } | null, again: boolean) => {
    if ((item.kind === "ticket" || item.kind === "receipt") && again) return setSheet("slip");
    if (item.kind === "memo" && again) return setSheet("memo");
    if (item.kind !== "photo") return;
    const k = p ? slotAt(frameOf(item.frame, item.aspect), p.x, p.y) : Math.max(0, item.photos.indexOf(null));
    setSlot({ id: item.id, slot: k });
    if (!item.photos[k]) setTool("photo");
    else if (again) setSheet("crop");
  };
  const picked = (list: Photo[]) => {
    setUrls((u) => ({ ...u, ...Object.fromEntries(list.map((p) => [p.id, p.url])) }));
    setPhotos((l) => [...list.filter((p) => !l.some((x) => x.id === p.id)), ...l]);
    if (slot) {
      edit({ items: putPhoto(draft.items, slot, list[0].id) });
      setSelected(slot.id);
      setTool("item");
    } else {
      edit({ items: withPhotos(draft.items, list) });
      setSelected(null);
    }
    vibrate(12);
  };
  const slip = (item: ReceiptItem | TicketItem) => {
    if (now?.kind === "ticket" || now?.kind === "receipt") {
      swap(now.id, item);
      return setSheet(null);
    }
    const receipt = item.kind === "receipt" && item.form !== "ticket";
    add({ id: newId(), ...item, ...(receipt ? { x: 0.7, y: 0.42, size: 0.42, rotation: 3 } : { x: 0.5, y: 0.8, size: 0.74, rotation: 357 }) });
    if (reducedMotion()) return;
    setTimeout(
      () => {
        vibrate(30);
      },
      receipt ? 1250 : 430,
    );
  };
  const layout = (id: LayoutId) => {
    const kept = draft.items.flatMap((i) => (i.kind === "photo" ? i.photos.filter((p) => p !== null) : [])).map((p) => p.id);
    const { items, left } = fillPhotos(layoutItems(id, newId), kept); // 붙여 둔 사진은 새 배치로 옮겨 담음
    if (left.length) toast(`칸이 모자라 사진 ${left.length}장은 뺐어요. 되돌리기로 돌아올 수 있어요`);
    edit({ paper: LAYOUTS[id].paper, items: [...items, ...draft.items.filter((i) => i.kind !== "photo" && !i.set)] });
    setSelected(null);
  };
  const frame = (f: FrameId) => {
    const size = { strip_t: 0.3, console_w: 0.86, web_s: 0.72, heart_s: 0.6, corsage_t: 0.46 }[f] ?? (f.endsWith("_w") ? 0.54 : 0.46);
    const item = emptyFrame(f, { ...spot(draft.items.length), size }, newId(), 0.8);
    add(item);
    setSlot({ id: item.id, slot: 0 });
    setTool("photo"); // 틀을 놓으면 바로 사진 고르기
  };

  const exportImage = async (shape: "page" | "desk" | "two") => {
    setSaving(false);
    setBusy(true);
    try {
      await flush();
      const right = { day, draft };
      const c =
        shape === "page"
          ? await diaryImage(draft, urls, 1200, day)
          : shape === "desk"
            ? await bookImage(book, urls, right)
            : await bookImage(book, { ...urls, ...spread?.urls }, right, spread && !isBlank(spread.left) ? { day: shiftDay(day, -1), draft: spread.left } : null);
      const p = await api.savePhoto({ blob: await canvasBlob(c, "image/jpeg", 0.92), kind: "diary", width: c.width, height: c.height });
      router.push(`/photo/${p.id}?new=1`);
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };

  const swipe = useSwipe(!editing, (dir) => go(shiftDay(day, dir)));
  const bare = !draft.items.length && !draft.strokes.length;
  const pressBgm = () => {
    if (!draft.bgm.length) return setSheet("bgm");
    if (mine) return toggleBgm();
    if (playBgm(day, draft.bgm)) return;
    toast("유튜브나 스포티파이 링크를 넣으면 여기서 바로 들을 수 있어요");
    setSheet("bgm");
  };
  const page = (board: ReactNode, write: boolean) => (
    <DiaryPaper
      day={day}
      paper={draft.paper}
      urls={urls}
      note={draft.note}
      onNote={write ? (note) => update((d) => ({ ...d, note })) : undefined}
      font={draft.font}
      bgm={draft.bgm}
      now={mine?.at ?? 0}
      playing={!!mine?.on}
      spill
      onBgm={write ? pressBgm : undefined}
    >
      {board}
    </DiaryPaper>
  );
  const body = (i: DiaryItem) => <DiaryBody item={i} urls={urls} slot={slotColor(draft.paper)} fresh={i.id === fresh} />;

  const title = { name: `${name}의 다이어리`, year: day.slice(0, 4) };
  const sheets = (
    <>
      <Sheet open={saving} onClose={() => setSaving(false)}>
        <h3 className="mb-3 text-[20px] font-bold">이미지로 만들기</h3>
        <div className="space-y-2 pb-2">
          {(
            [
              ["page", "이 날 한 장", "종이만 깔끔하게"],
              ["desk", "책상 위 다이어리", "표지와 책상까지 함께"],
              ["two", "펼친 두 쪽", "하루 전 장과 나란히"],
            ] as const
          ).map(([id, label, desc]) => (
            <button key={id} onClick={() => exportImage(id)} className="key flex min-h-16 w-full flex-col justify-center px-5 text-left">
              <span className="text-[16px] font-semibold">{label}</span>
              <span className="text-[13px] text-sub">{desc}</span>
            </button>
          ))}
        </div>
      </Sheet>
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
        <input
          autoFocus
          aria-label="사진 아래 글"
          value={photo?.caption ?? ""}
          maxLength={20}
          placeholder="20자까지"
          onChange={(e) => photo && edit({ items: draft.items.map((i) => (i.id === photo.id ? ({ ...i, caption: e.target.value } as DiaryItem) : i)) }, "caption")}
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && setSheet(null)}
          className="field mb-4 h-12 w-full px-1 text-[16px] outline-none"
        />
      </Sheet>
      <SlipSheet
        open={sheet === "slip"}
        day={day}
        photos={photos}
        ticket={now?.kind === "ticket" ? now : null}
        receipt={now?.kind === "receipt" ? now : null}
        onClose={() => setSheet(null)}
        onSlip={slip}
        onPhoto={(p) => add(freePhoto(p, draft.items.length, false))}
      />
      <BgmSheet open={sheet === "bgm"} bgm={draft.bgm} onChange={(bgm) => (update((d) => ({ ...d, bgm })), relistBgm(day, bgm))} onClose={() => setSheet(null)} />
      <FontSheet open={sheet === "font"} value={draft.font} sample={draft.note} onPick={(font) => update((d) => ({ ...d, font }))} onClose={() => setSheet(null)} />
      <MemoSheet
        open={sheet === "memo"}
        first={now?.kind === "memo" ? now : null}
        onClose={() => setSheet(null)}
        onDone={(m) => {
          if (now?.kind !== "memo") return add({ id: newId(), kind: "memo", style: m.style, tint: m.tint, title: m.title, text: m.text, ...spot(draft.items.length), size: memoSize(m.style) });
          swap(now.id, { style: m.style, tint: m.tint, title: m.title, text: m.text });
          setSheet(null);
        }}
      />
      <ClearSheet
        open={clearing}
        desc="지운 뒤에도 되돌리기로 돌아올 수 있어요. 앨범의 사진은 그대로 있어요."
        onClose={() => setClearing(false)}
        choices={[
          { label: "꾸민 것만 (사진은 남기기)", off: !draft.items.some((i) => i.kind !== "photo") && !draft.strokes.length, onClick: () => (edit({ items: draft.items.filter((i) => i.kind === "photo"), strokes: [] }), setSelected(null)) },
          { label: "펜으로 그린 것만", off: !draft.strokes.length, onClick: () => edit({ strokes: [] }) },
          { label: "이 날 전부", danger: true, onClick: () => (edit({ items: [], strokes: [], note: "", paper: "white", bgm: [] }), setSelected(null)) },
        ]}
      />
    </>
  );

  if (editing)
    return (
      <Machine
        back={finish}
        inner={selected ? () => select(null) : null}
        exit="꾸미기 끝내기"
        title={`${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일`}
        ready
        saving={false}
        onDone={finish}
        aspect={PAGE_ASPECT}
        desk={deskUrl(book.desk)}
        stage={
          <Book book={book} opening={opening} title={title} onOpened={opened}>
            {page(
              <DecoBoard
                snap
                spill
                items={draft.items}
                strokes={draft.strokes}
                aspect={BOARD_ASPECT}
                selected={selected}
                onSelect={select}
                onTap={tap}
                onMove={(id, p) => edit({ items: draft.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }, `move ${id}`)}
                onRemove={(id) => {
                  edit({ items: draft.items.filter((i) => i.id !== id) });
                  select(null);
                }}
                render={body}
                label={diaryLabel}
                pen={tool === "pen" ? { ...pen, onStroke: (s) => edit({ strokes: [...draft.strokes, { ...s, points: s.points.map(([x, y]): [number, number] => [Number(x.toFixed(4)), Number(y.toFixed(4))]) }] }) } : null}
              />,
              false,
            )}
          </Book>
        }
        hint={HINT[tool] ?? "끌어서 옮기고 두 손가락으로 키워요"}
        history={history}
        clear={isBlank(draft) ? null : () => setClearing(true)}
        picked={
          now
            ? (act) => {
                const r = actOn(draft.items, now.id, act);
                edit({ items: r.items });
                if (r.selected) setSelected(r.selected);
                else select(null);
              }
            : null
        }
      >
        <Tray
          label="다이어리 꾸미기"
          tool={tool}
          setTool={(t) => pickTool(t as ToolId)}
          tabs={[
            ...(now && OWN.has(now.kind) ? [{ id: "item", label: now.kind === "photo" ? "이 사진" : now.kind === "text" ? "이 글자" : "고치기" }] : []),
            { id: "layout", label: "템플릿" },
            { id: "photo", label: "사진" },
            { id: "sticker", label: "스티커" },
            { id: "text", label: "글씨" },
            { id: "tape", label: "테이프" },
            { id: "doodle", label: "낙서" },
            { id: "pen", label: "펜" },
            { id: "memo", label: "메모", onOpen: () => (setSelected(null), setSheet("memo")) },
            { id: "slip", label: "영수증", onOpen: () => (setSelected(null), setSheet("slip")) },
            { id: "frame", label: "틀" },
            { id: "paper", label: "속지" },
            { id: "book", label: "책상과 표지" },
          ]}
        >
          {tool === "photo" && <PhotoTray key={slot ? "one" : "many"} day={day} photos={photos} multi={!slot} onPick={picked} />}
          {tool === "sticker" && <StickerDrawer onPick={(sticker, drop) => add({ id: newId(), kind: "sticker", sticker, ...spot(draft.items.length), size: stickerSize(sticker), ...drop })} />}
          {tool === "text" && (
            <TextTool
              initial={DIARY_FONT}
              plain
              onAdd={(text, color, font, ink) => add({ id: newId(), kind: "text", color, font, ink, x: 0.5, y: 0.8, rotation: 0, ...layText(text, font, 0.8, text.includes("\n") ? 0.066 : 0.08) } as DiaryItem & DecoItem)}
            />
          )}
          {tool === "item" && now?.kind === "text" && (
            <TextTool key={now.id} plain first={now} onAdd={(text, color, font, ink) => edit({ items: draft.items.map((i) => (i.id === now.id ? ({ ...i, text, color, font, ink, set: undefined, size: fitText(text, font, 0.96, i.size) } as DiaryItem) : i)) }, `text ${now.id}`)} />
          )}
          {tool === "doodle" && <DoodleTool pen={pen} setPen={setPen} onPick={(doodle) => add({ id: newId(), kind: "doodle", doodle, color: pen.color, ink: pen.ink, ...spot(draft.items.length), size: 0.16 })} />}
          {tool === "pen" && <PenTool pen={pen} setPen={setPen} onUndo={draft.strokes.length ? () => edit({ strokes: draft.strokes.slice(0, -1) }) : null} onClear={() => edit({ strokes: [] })} />}
          {(tool === "layout" || tool === "frame" || tool === "paper" || tool === "tape" || tool === "book") && (
            <DecorTray
              tab={tool}
              paper={draft.paper}
              photos={photos}
              onLayout={layout}
              onFrame={frame}
              onPaper={(paper) => edit({ paper })}
              onPaperPhoto={(p) => {
                setUrls((u) => ({ ...u, [p.id]: p.url }));
                setPhotos((l) => [p, ...l]);
                edit({ paper: `photo:${p.id}` });
              }}
              onTape={(tape: TapeId) => add({ id: newId(), kind: "tape", tape, x: 0.5, y: 0.14 + (draft.items.length % 5) * 0.08, size: 0.28, rotation: 352 })}
              onCover={() => setOpening(true)}
            />
          )}
          {tool === "item" && now && !photo && now.kind !== "text" && (
            <button onClick={() => setSheet(now.kind === "memo" ? "memo" : "slip")} className="grad-primary h-14 w-full text-[15px] font-semibold">
              {now.kind === "memo" ? "글과 모양 고치기" : "영수증, 티켓 고치기"}
            </button>
          )}
          {tool === "item" && photo && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setSlot({ id: photo.id, slot: at });
                    setTool("photo");
                  }}
                  className="key h-12 text-[14px] font-semibold"
                >
                  {filled ? "다른 사진으로" : "사진 넣기"}
                </button>
                <button onClick={() => setSheet("crop")} disabled={!filled} className="key h-12 text-[14px] font-semibold">
                  위치와 비율 맞추기
                </button>
                {FRAMES[photo.frame]?.caption && (
                  <button onClick={() => setSheet("caption")} className="key h-12 text-[14px] font-semibold">
                    아래에 글 쓰기
                  </button>
                )}
                {flipped(photo.frame) && (
                  <button onClick={() => swap(photo.id, { frame: flipped(photo.frame), size: Math.min(0.9, photo.size * (photo.frame.endsWith("_w") ? 0.8 : 1.25)) })} className="key h-12 text-[14px] font-semibold">
                    틀 가로세로 바꾸기
                  </button>
                )}
              </div>
              {filled && urls[filled.id] && (
                <section>
                  <div className="mb-2 flex h-10 items-center justify-between">
                    <h3 className="text-[15px] font-semibold">필터</h3>
                    <button onClick={() => edit({ items: draft.items.map((i) => (i.kind === "photo" ? { ...i, tone: photo.tone } : i)) })} className="flex min-h-10 items-center text-[13px] text-ink-2 underline underline-offset-4">
                      모든 사진에 같게
                    </button>
                  </div>
                  <ToneGrid url={urls[filled.id]} value={toneOf(photo.tone)} onPick={(tone) => swap(photo.id, { tone })} />
                </section>
              )}
            </div>
          )}
        </Tray>
        {sheets}
      </Machine>
    );

  return (
    <main className="overflow-x-clip px-5 pb-6">
      <SectionTabs section="album" current="/binder/diary" />
      <div className="mt-1 mb-2 flex items-center justify-between text-[14px]">
        <div role="tablist" className="flex gap-1.5">
          {(
            [
              ["day", "하루"],
              ["two", "두 쪽"],
              ["all", "모아보기"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={view === id} onClick={() => (id === "all" ? flush().then(() => setView("all")) : setView(id))} className={cx("key-sm h-11 px-3 font-semibold", view === id ? "grad-primary key-down" : "key")}>
              {label}
            </button>
          ))}
        </div>
        {view !== "all" && (
          <button onClick={() => startEdit(bare ? "layout" : "sticker")} className="key key-on key-sm flex h-11 items-center gap-1.5 px-4 font-semibold">
            <IconPalette size={16} /> 꾸미기
          </button>
        )}
      </div>
      {view === "all" ? (
        <DiaryGallery days={days} onOpen={go} />
      ) : (
        <>
          <WeekStrip day={day} today={today} days={days} onGo={go} />
          {view === "two" && (
            <div className="mt-3">
              <Spread day={day} draft={draft} urls={urls} book={book} onOpen={go} onLoad={setSpread} />
              <p className="mt-3 text-center text-[13px] text-sub">한쪽을 누르면 그날이 열려요</p>
            </div>
          )}
          {view === "day" && (
            <Desk book={book} className="-mx-5 mt-3 overflow-hidden px-4 py-7">
              <div {...swipe} className="mx-auto w-[88%] translate-x-[3%] touch-pan-y" style={{ maxWidth: "58dvh" }}>
                <Book book={book} opening={opening} title={title} onOpened={opened}>
                  <PageFlip day={day} onDone={() => (moving.current = false)}>
                    {page(
                      <div className="relative">
                        <div inert>
                          <DecoBoard spill items={draft.items} strokes={draft.strokes} aspect={BOARD_ASPECT} selected={null} onSelect={() => {}} onMove={() => {}} onRemove={() => {}} render={body} label={diaryLabel} />
                        </div>
                        {/* 판 어디를 눌러도 꾸미기 시작 */}
                        {bare ? (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3cqw]">
                            {(
                              [
                                ["layout", "템플릿으로 시작"],
                                ["photo", "사진 넣기"],
                              ] as const
                            ).map(([t, label]) => (
                              <button key={t} onClick={() => startEdit(t)} className="flex h-[13cqw] min-h-11 w-[62cqw] items-center justify-center gap-2 border-2 border-dashed border-[#d5ccd3] bg-[#fff]/80 text-[4cqw] font-semibold text-[#7a7078]">
                                {t === "photo" ? <IconImage size={18} /> : <IconPalette size={18} />}
                                {label}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <button aria-label="이 날 꾸미기" onClick={() => startEdit("sticker")} className="absolute inset-0 size-full" />
                        )}
                      </div>,
                      true,
                    )}
                  </PageFlip>
                </Book>
              </div>
            </Desk>
          )}

          <div className="mt-5 grid grid-cols-3 gap-2 text-[13px]">
            <button onClick={() => setSheet("font")} className="key h-12 truncate px-1 font-semibold">
              글씨체
            </button>
            <button onClick={() => setSheet("bgm")} className="key h-12 px-1 font-semibold">
              BGM {draft.bgm.length > 0 && draft.bgm.length}
            </button>
            <button onClick={() => (view === "two" ? exportImage("two") : setSaving(true))} disabled={busy || (isBlank(draft) && view !== "two")} className="key flex h-12 items-center justify-center px-1 font-semibold">
              {busy ? <Spinner /> : "이미지로"}
            </button>
          </div>
          <div className="mt-2 flex h-11 items-center justify-between text-[14px] font-semibold">
            <button aria-label="앞 날" onClick={() => go(shiftDay(day, -1))} className="flex h-11 items-center gap-1.5 pr-3">
              <IconBack size={13} /> {weekdayLabel(shiftDay(day, -1))}요일
            </button>
            <button aria-label="다음 날" disabled={day >= today} onClick={() => go(shiftDay(day, 1))} className="flex h-11 items-center gap-1.5 pl-3 disabled:opacity-30">
              {weekdayLabel(shiftDay(day, 1))}요일 <IconChevron size={13} />
            </button>
          </div>
        </>
      )}
      {sheets}
    </main>
  );
}

/** 고르면 따로 바꿀 것이 있는 것들 */
const OWN = new Set<DiaryItem["kind"]>(["text", "photo", "memo", "receipt", "ticket"]);
const HINT: Partial<Record<ToolId, string>> = {
  photo: "빈칸을 누르거나 아래에서 골라요",
  sticker: "누르거나, 꾹 눌러 끌어다 놓아요",
  pen: "종이 위에 바로 그려요",
  layout: "사진과 글만 바꾸면 돼요",
};

export default function DiaryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Loader />
    </Suspense>
  );
}
