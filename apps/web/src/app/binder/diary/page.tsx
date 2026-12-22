"use client";

// 바인더 꾸미기 페이지: 달마다 사진 · 테이프 · 스티커를 겹쳐 붙이는 다이어리. 나만 보고, 바꾸면 저절로 저장됨
//   /binder/diary                     이번 달
//   /binder/diary?m=2026-12&p=2       그 달의 두 번째 장
//   /binder/diary?photo=<사진 id>      이 사진을 붙이고 시작

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { BINDER_COVERS, useBinderCover } from "@/lib/binder";
import { newId, type DecoItem } from "@/lib/booth/deco";
import { kstDate } from "@/lib/date";
import { vibrate } from "@/lib/device";
import { DIARY_ASPECT, FRAMES, MONTHS, PAPERS, TAPES, autoPage, isMonth, isPaper, type DiaryDraft, type DiaryItem, type FrameId, type PaperId, type TapeId } from "@/lib/diary";
import { diaryImage, paperUrl } from "@/lib/diary-draw";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { canvasBlob } from "@/lib/image";
import { reducedMotion, sfx } from "@/lib/sfx";
import { stickerUrl } from "@/lib/stickers";
import { DIARY_PAGES, type Photo } from "@/lib/types";
import { uploadPhoto } from "@/lib/upload";
import { Button, ConfirmSheet, ErrorState, Loading, Spinner, TopBar, cx, useToast } from "@/components/ui";
import { IconBack, IconChevron, IconPlus } from "@/components/icons";
import { DecoBoard } from "@/components/booth/DecoBoard";
import { DEFAULT_PEN, DecoTools } from "@/components/booth/DecoTools";
import { PhotoSource } from "@/components/booth/PhotoSource";
import { DiaryBody, FrameView, TapeView, diaryLabel } from "@/components/diary/DiaryBody";

const TAB_COLORS = ["#eac6f4", "#f7c3e0", "#f9b9bd", "#fbd0b5", "#fbf0b3", "#dff3b4", "#bdf0c4", "#b4efe3", "#b8e4f7", "#bcd0f8", "#cdc4f8", "#e4c0ee"];

function Loader() {
  const sp = useSearchParams();
  const m = sp.get("m");
  const month = isMonth(m) ? m : kstDate().slice(0, 7);
  const page = Math.min(DIARY_PAGES, Math.max(1, Math.trunc(Number(sp.get("p"))) || 1));
  const adding = sp.get("photo");
  const { data, error, loading, reload } = useLoad(async () => {
    const [saved, pages, photos] = await Promise.all([api.getDiaryPage(month, page), api.listDiary(), api.listPhotos()]);
    const items = (saved?.items ?? []) as DiaryItem[];
    const urls: Record<string, string> = Object.fromEntries(photos.map((p) => [p.id, p.url]));
    const missing = [...new Set(items.flatMap((i) => (i.kind === "photo" && !urls[i.photo_id] ? [i.photo_id] : [])))];
    const paper = saved?.paper ?? "grid";
    return {
      month,
      page,
      draft: { paper: isPaper(paper) ? paper : "grid", items, strokes: (saved?.strokes ?? []) as DiaryDraft["strokes"] } satisfies DiaryDraft,
      pages,
      photos: photos.filter((p) => p.kind !== "diary"),
      urls: missing.length ? { ...urls, ...(await api.photoUrls(missing)) } : urls,
      adding: photos.find((p) => p.id === adding) ?? null,
    };
  }, [month, page, adding]);
  if (error && !loading) return <ErrorState message={error} onRetry={() => reload()} />;
  if (!data) return <Loading />;
  // 다음 장을 읽는 동안에는 지금 장을 그대로 두고, 다 읽으면 새로 시작
  return <Editor key={`${data.month}:${data.page}`} {...data} />;
}

type Props = { month: string; page: number; draft: DiaryDraft; pages: { month: string; page: number }[]; photos: Photo[]; urls: Record<string, string>; adding: Photo | null };

const photoItem = (p: { id: string; width: number; height: number }, frame: FrameId, n: number): DiaryItem => {
  const aspect = p.width / p.height;
  const strip = aspect < 0.62; // 세로 스트립은 자르지 않게
  return {
    id: newId(),
    kind: "photo",
    photo_id: p.id,
    aspect,
    frame: strip ? "plain" : frame,
    caption: "",
    x: 0.5 + ((n % 3) - 1) * 0.12,
    y: 0.42 + ((n % 4) - 1.5) * 0.08,
    size: strip ? 0.26 : 0.46,
    rotation: (352 + ((n * 53) % 16)) % 360,
  };
};

/** 고른 것에 할 수 있는 일: 겹친 순서, 사진이면 틀 바꾸기 */
function ItemMenu({ item, onStack, onFrame }: { item: DiaryItem; onStack: (front: boolean) => void; onFrame: (f: FrameId) => void }) {
  const chip = "h-9 shrink-0 rounded-full px-3 text-[13px]";
  return (
    <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
      <button onClick={() => onStack(true)} className={cx(chip, "bg-ink/5 font-bold")}>
        맨 앞으로
      </button>
      <button onClick={() => onStack(false)} className={cx(chip, "bg-ink/5 font-bold")}>
        맨 뒤로
      </button>
      {item.kind === "photo" &&
        (Object.keys(FRAMES) as FrameId[]).map((f) => (
          <button key={f} aria-pressed={item.frame === f} onClick={() => onFrame(f)} className={cx(chip, item.frame === f ? "bg-ink/10 font-bold" : "text-sub")}>
            {FRAMES[f].label}
          </button>
        ))}
    </div>
  );
}

function Editor({ month, page, draft: first, pages, photos, urls: known, adding }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [cover] = useBinderCover();
  const [draft, setDraft] = useState<DiaryDraft>(() => (adding ? { ...first, items: [...first.items, photoItem(adding, "polaroid", first.items.length)] } : first));
  const [past, setPast] = useState<DiaryDraft[]>([]);
  const [urls, setUrls] = useState(known);
  const [tool, setTool] = useState("photo");
  const [pen, setPen] = useState(DEFAULT_PEN);
  const [frame, setFrame] = useState<FrameId>("polaroid");
  const [selected, setSelected] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [busy, setBusy] = useState<null | "export" | "upload">(null);
  const [saving, setSaving] = useState<"idle" | "wait" | "fail">(adding ? "wait" : "idle");

  // 저장: 손을 멈추고 0.9초 뒤, 다른 장으로 가기 전, 화면을 나갈 때
  const latest = useRef(draft);
  const dirty = useRef(!!adding);
  const flush = useCallback(async () => {
    if (!dirty.current) return true;
    dirty.current = false;
    try {
      const { items, strokes, paper } = latest.current;
      if (items.length || strokes.length || paper !== "grid") await api.saveDiaryPage({ month, page, paper, items, strokes });
      else await api.deleteDiaryPage(month, page); // 빈 장은 남기지 않음
      if (!dirty.current) setSaving("idle");
      return true;
    } catch (e) {
      dirty.current = true;
      setSaving("fail");
      toast(errorMessage(e));
      return false;
    }
  }, [month, page, toast]);
  useEffect(() => {
    latest.current = draft;
    if (!dirty.current) return;
    const t = setTimeout(flush, 900);
    return () => clearTimeout(t);
  }, [draft, flush]);
  useEffect(() => {
    const hide = () => void (document.visibilityState === "hidden" && flush());
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      flush();
    };
  }, [flush]);

  // 새로고침했을 때 같은 사진이 또 붙지 않게 주소에서 뺌
  useEffect(() => {
    if (adding) window.history.replaceState(null, "", `/binder/diary?m=${month}&p=${page}`);
  }, [adding, month, page]);

  const update = (make: (d: DiaryDraft) => DiaryDraft) => {
    dirty.current = true;
    setSaving("wait");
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
  const add = (item: DiaryItem) => {
    edit({ items: [...draft.items, item] });
    setSelected(item.id);
    if (!reducedMotion()) sfx.snap();
    vibrate(12);
  };
  const patched = (id: string, p: object) => (d: DiaryDraft) => ({ ...d, items: d.items.map((i) => (i.id === id ? ({ ...i, ...p } as DiaryItem) : i)) });
  const reframe = (id: string, f: FrameId) => edit({ items: draft.items.map((i) => (i.id === id ? ({ ...i, frame: f } as DiaryItem) : i)) });
  /** 겹쳤을 때 순서 바꾸기 */
  const restack = (item: DiaryItem, front: boolean) => {
    const rest = draft.items.filter((i) => i !== item);
    edit({ items: front ? [...rest, item] : [item, ...rest] });
  };

  const [year, mm] = month.split("-").map(Number);
  const thisMonth = kstDate().slice(0, 7);
  const count = Math.max(page, ...pages.filter((p) => p.month === month).map((p) => p.page));
  const go = async (m: string, p = 1) => {
    if ((m === month && p === page) || !(await flush())) return;
    if (!reducedMotion()) sfx.page();
    vibrate(12);
    router.replace(`/binder/diary?m=${m}&p=${p}`, { scroll: false });
  };

  const inMonth = (p: Photo) => kstDate(new Date(p.created_at)).startsWith(month);
  const monthPhotos = photos.filter(inMonth);
  const autoPhotos = monthPhotos.slice((page - 1) * 4); // 뒷장은 앞장에 쓴 사진 다음부터
  const otherPhotos = photos.filter((p) => !inMonth(p)).slice(0, 40);

  const upload = async (c: HTMLCanvasElement) => {
    setBusy("upload");
    try {
      const p = await uploadPhoto(c);
      setUrls((u) => ({ ...u, [p.id]: p.url }));
      add(photoItem(p, frame, draft.items.length));
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };
  const exportImage = async () => {
    setBusy("export");
    try {
      await flush();
      const c = await diaryImage(draft, urls);
      const p = await api.savePhoto({ blob: await canvasBlob(c, "image/jpeg", 0.92), kind: "diary", width: c.width, height: c.height });
      router.push(`/photo/${p.id}?new=1`);
    } catch (e) {
      toast(errorMessage(e));
      setBusy(null);
    }
  };

  const now = draft.items.find((i) => i.id === selected) ?? null;
  const empty = !draft.items.length && !draft.strokes.length;
  const charm = BINDER_COVERS[cover].charm;
  const thumb = (p: Photo) => (
    <button key={p.id} aria-label={`${p.people.map((x) => x.nickname).join(", ")} 사진 붙이기`} onClick={() => add(photoItem(p, frame, draft.items.length))} className="h-[84px] shrink-0 overflow-hidden rounded-[8px] active:opacity-70">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.url} alt="" loading="lazy" className="h-full" style={{ aspectRatio: p.width / p.height }} />
    </button>
  );

  const photoTab = (
    <div className="space-y-3">
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5">
        {(Object.keys(FRAMES) as FrameId[]).map((f) => (
          <button key={f} aria-pressed={frame === f} onClick={() => setFrame(f)} className={cx("w-[68px] shrink-0 rounded-[14px] pt-2 pb-1.5 text-[12px]", frame === f ? "font-bold ring-2 ring-(--t-accent) ring-inset" : "text-sub")}>
            <span className="flex h-12 items-center justify-center">
              <FrameView frame={f} aspect={1} width={f === "digicam" ? "46px" : "40px"} />
            </span>
            <span className="mt-1 block">{FRAMES[f].label}</span>
          </button>
        ))}
      </div>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5">
        <button onClick={() => setPicking(true)} disabled={!!busy} className="flex h-[84px] w-[72px] shrink-0 flex-col items-center justify-center gap-1 rounded-[8px] border-2 border-dashed border-ink/20 text-[12px] font-bold text-sub">
          {busy === "upload" ? <Spinner /> : <IconPlus size={22} />}
          새 사진
        </button>
        {monthPhotos.map(thumb)}
        {monthPhotos.length > 0 && otherPhotos.length > 0 && <span aria-hidden className="w-px shrink-0 bg-ink/15" />}
        {otherPhotos.map(thumb)}
      </div>
      {!photos.length && <p className="text-[14px] text-sub">네컷이나 포카를 만들면 여기에서 바로 붙일 수 있어요</p>}
    </div>
  );
  const tapeTab = (
    <div className="grid grid-cols-3 gap-2">
      {(Object.keys(TAPES) as TapeId[]).map((t, i) => (
        <button
          key={t}
          onClick={() => add({ id: newId(), kind: "tape", tape: t, x: 0.5, y: 0.2 + ((draft.items.length + i) % 5) * 0.1, size: 0.3, rotation: (340 + ((draft.items.length * 41) % 40)) % 360 })}
          className="flex h-[74px] flex-col items-center justify-center gap-2 rounded-[14px] bg-ink/5 text-[12px] text-sub active:opacity-70"
        >
          <TapeView tape={t} width="84px" />
          {TAPES[t].label}
        </button>
      ))}
    </div>
  );
  const paperTab = (
    <div className="grid grid-cols-4 gap-2">
      {(Object.keys(PAPERS) as PaperId[]).map((p) => (
        <button key={p} aria-pressed={draft.paper === p} onClick={() => edit({ paper: p })} className={cx("rounded-[14px] p-1.5 text-[12px]", draft.paper === p ? "font-bold ring-2 ring-(--t-accent)" : "text-sub")}>
          <span className="block h-[72px] rounded-[9px] ring-1 ring-ink/10" style={{ background: `url(${paperUrl(p)}) 0 0 / 220%` }} />
          <span className="mt-1 block">{PAPERS[p].label}</span>
        </button>
      ))}
    </div>
  );

  return (
    <main className="px-5 pb-8">
      <TopBar
        back="/binder"
        title={
          <span className="flex items-center tabular-nums">
            <button aria-label="지난해" onClick={() => go(`${year - 1}-${month.slice(5)}`)} className="flex size-10 items-center justify-center text-sub">
              <IconBack size={17} />
            </button>
            {year} 다이어리
            <button aria-label="다음 해" disabled={year >= Number(thisMonth.slice(0, 4))} onClick={() => go([`${year + 1}-${month.slice(5)}`, thisMonth].sort()[0])} className="flex size-10 items-center justify-center text-sub disabled:opacity-25">
              <IconChevron size={17} />
            </button>
          </span>
        }
        className="-mx-5"
        right={
          <button onClick={exportImage} disabled={!!busy || empty} className="grad-primary flex h-10 min-w-16 items-center justify-center rounded-full px-4 text-[14px] font-bold disabled:opacity-40">
            {busy === "export" ? <Spinner light /> : "이미지로"}
          </button>
        }
      />
      <div className="dy" data-cover={cover}>
        <div className="dy-page">
          <DecoBoard
            items={draft.items}
            strokes={draft.strokes}
            aspect={DIARY_ASPECT}
            selected={selected}
            onSelect={setSelected}
            onMove={(id, p) => update(patched(id, p))}
            onRemove={(id) => edit({ items: draft.items.filter((i) => i.id !== id) })}
            render={(i) => <DiaryBody item={i} url={i.kind === "photo" ? urls[i.photo_id] : undefined} />}
            label={diaryLabel}
            pen={
              tool === "pen"
                ? { ...pen, onStroke: (s) => edit({ strokes: [...draft.strokes, { ...s, points: s.points.map(([x, y]): [number, number] => [Number(x.toFixed(4)), Number(y.toFixed(4))]) }] }) }
                : null
            }
            // eslint-disable-next-line @next/next/no-img-element
            background={<img src={paperUrl(draft.paper)} alt="" draggable={false} className="absolute inset-0 size-full" />}
          />
          <span aria-hidden className="dy-gutter" />
          <span aria-hidden className="bk-leaf dy-leaf" />
          {empty && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 px-10 text-center">
              <p className={cx("text-[15px] leading-relaxed", draft.paper === "choco" || draft.paper === "denim" ? "text-[#fff]" : "text-[#6b5f66]")}>
                {autoPhotos.length ? `${mm}월에 찍은 사진이 ${autoPhotos.length}장 있어요` : "사진과 스티커를 붙여 보세요"}
              </p>
              {autoPhotos.length > 0 && (
                <Button size="md" className="pointer-events-auto" onClick={() => edit({ items: autoPage(autoPhotos, month, newId) })}>
                  사진으로 채워 보기
                </Button>
              )}
            </div>
          )}
        </div>
        {[8, 23, 38, 58, 73, 88].map((top) => (
          <span key={top} aria-hidden className="dy-ring" style={{ top: `${top}%` }} />
        ))}
        <nav aria-label="달" className="dy-tabs">
          {MONTHS.map((label, i) => {
            const m = `${year}-${String(i + 1).padStart(2, "0")}`;
            const used = pages.some((p) => p.month === m);
            return (
              <button key={m} aria-label={`${i + 1}월${used ? ", 꾸민 장 있음" : ""}`} aria-current={m === month ? "page" : undefined} disabled={m > thisMonth} onClick={() => go(m)} style={{ background: TAB_COLORS[i] }}>
                <span>{label}</span>
                {used && <i aria-hidden />}
              </button>
            );
          })}
        </nav>
        {charm && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={stickerUrl(charm)} alt="" className="dy-charm" />
        )}
      </div>

      <div className="mt-2 flex h-11 items-center gap-1.5">
        <button onClick={undo} disabled={!past.length} className="h-9 shrink-0 rounded-full bg-ink/5 px-3.5 text-[13px] font-bold disabled:opacity-40">
          되돌리기
        </button>
        {now && tool !== "pen" ? (
          <ItemMenu item={now} onStack={(front) => restack(now, front)} onFrame={(f) => reframe(now.id, f)} />
        ) : (
          <>
            {!empty && (
              <button onClick={() => setClearing(true)} className="h-9 shrink-0 rounded-full px-2 text-[13px] text-sub">
                비우기
              </button>
            )}
            <span role="status" className="min-w-0 flex-1 truncate text-center text-[12px] text-sub">
              {saving === "idle" ? "저장됨" : saving === "fail" ? "저장하지 못했어요" : "저장 중…"}
            </span>
            <div className="flex shrink-0 items-center text-[14px] font-bold tabular-nums">
              <button aria-label="앞 장" disabled={page === 1} onClick={() => go(month, page - 1)} className="flex size-10 items-center justify-center disabled:opacity-25">
                <IconBack size={20} />
              </button>
              {page} / {count}
              <button aria-label={page < count ? "뒷장" : "새 장"} disabled={page === count && (page === DIARY_PAGES || empty)} onClick={() => go(month, page + 1)} className="flex size-10 items-center justify-center disabled:opacity-25">
                {page < count ? <IconChevron size={20} /> : <IconPlus size={20} />}
              </button>
            </div>
          </>
        )}
      </div>
      {now?.kind === "photo" && tool !== "pen" && (now.frame === "polaroid" || now.frame === "black") && (
        <input
          aria-label="사진 아래 글"
          value={now.caption}
          maxLength={20}
          placeholder="사진 아래에 한마디"
          onChange={(e) => update(patched(now.id, { caption: e.target.value }))}
          className="mt-1 mb-1.5 h-11 w-full rounded-full bg-ink/5 px-4 text-[16px] outline-none focus:ring-2 focus:ring-(--t-accent)"
        />
      )}

      <DecoTools
        // 스티커 · 글자 도구는 뒤에 자기 것만 더하고, 사진 · 테이프는 건드리지 않음
        deco={{ items: draft.items as DecoItem[], strokes: draft.strokes }}
        setDeco={(d) => edit({ items: d.items as DiaryItem[], strokes: d.strokes })}
        tool={tool}
        setTool={(t) => {
          setTool(t);
          if (t === "pen") setSelected(null);
        }}
        pen={pen}
        setPen={setPen}
        onAdded={setSelected}
        phrases={[`${mm}월의 우리`, kstDate().slice(2).replaceAll("-", ".")]}
        lead={[
          { id: "photo", label: "사진", body: photoTab },
          { id: "tape", label: "테이프", body: tapeTab },
        ]}
        extra={[{ id: "paper", label: "종이", body: paperTab }]}
      />

      <PhotoSource open={picking} onClose={() => setPicking(false)} onPick={upload} />
      <ConfirmSheet
        open={clearing}
        title="이 장을 비울까요?"
        desc="붙인 것과 그린 것이 모두 없어져요. 앨범의 사진은 그대로 있어요."
        confirmLabel="비우기"
        danger
        onConfirm={() => {
          edit({ items: [], strokes: [] });
          setSelected(null);
          setClearing(false);
        }}
        onClose={() => setClearing(false)}
      />
    </main>
  );
}

export default function DiaryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Loader />
    </Suspense>
  );
}
