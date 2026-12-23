"use client";

// 스티커북 한 페이지: 멤버들이 동시에 붙이고 옮김. 움직임은 손을 뗄 때 저장하고, 다른 멤버 화면에는 실시간으로 반영

import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { kstDate, shiftDay } from "@/lib/date";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { buildReceipt } from "@/lib/receipt";
import { SafetyMenu, type SafetyTarget } from "@/components/SafetyMenu";
import type { BookComment, BookContent, BookItem, BookPlacement, Fam, Photo, Profile } from "@/lib/types";
import { Button, ErrorState, Loading, Sheet, TopBar, cx, useToast } from "@/components/ui";
import { IconChat, IconCheck, IconClose, IconImage, IconPalette, IconReceipt, IconTrash, Sparkle } from "@/components/icons";
import { FamThemeScope } from "@/components/ThemeRuntime";
import { BookPaper } from "@/components/book/BookPaper";
import { DockTool as Tool } from "@/components/diary/DockTool";
import { PageFlip } from "@/components/diary/PageFlip";
import { WeekStrip } from "@/components/diary/WeekStrip";
import { useSwipe } from "@/lib/swipe";
import { stickerSize } from "@/lib/stickers";
import { StickerDrawer } from "@/components/booth/DecoTools";
import { ClearSheet } from "@/components/paper/ClearSheet";
import { MemoSheet } from "@/components/paper/MemoSheet";
import { SlipView } from "@/components/paper/PaperCanvas";
import { FormTabs, TintDots } from "@/components/paper/Pickers";
import { ToneSheet } from "@/components/paper/ToneSheet";
import { MEMO_TINTS, memoSize, readMemo, type Memo } from "@/lib/memo";
import { bookSlip, readForm, readTint } from "@/lib/receipt-draw";
import { isTone } from "@/lib/toned";

type BookSlipContent = Extract<BookContent, { kind: "receipt" }>;
const todayReceipt = async (nickname: string) => {
  const r = buildReceipt(await api.getReceipt());
  return { nickname, steps: r.steps, km: Number(((r.steps * 0.72) / 1000).toFixed(2)), points: r.total };
};
/** 글이 없는 폴더는 빈칸 하나로 (서버가 빈 글을 받지 않음) */
const memoContent = (m: Memo): BookContent => ({ kind: "text", text: m.text.trim() || " ", color: MEMO_TINTS[m.tint].base, style: m.style, tint: m.tint, title: m.title });

const spot = (i: number) => ({ x: 0.5 + ((i % 3) - 1) * 0.16, y: 0.45 + ((i % 4) - 1.5) * 0.09, rotation: ((i * 53) % 16) - 8 });

function PageLoader() {
  const { id, day } = useParams<{ id: string; day: string }>();
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(day) && day <= kstDate();
  const { data, error, loading, reload } = useLoad(async () => {
    const [f, me, days] = await Promise.all([api.getFam(id), api.getMe(), api.listBookDays(id)]);
    return { fam: f.fam, me, days: days.filter((d) => d.item_count > 0).map((d) => d.day) };
  }, [id]);
  if (!valid) return <ErrorState message="아직 없는 페이지예요." />;
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "스티커북을 불러오지 못했어요."} onRetry={() => reload()} />;
  return <BookPageView first={day} {...data} />;
}

function BookPageView({ fam, me, days, first }: { fam: Fam; me: Profile; days: string[]; first: string }) {
  const [want, setWant] = useState(first);
  const toast = useToast();
  const { data, setData, error, loading, reload } = useLoad(async () => ({ day: want, ...(await api.getBookPage(fam.id, want)) }), [fam.id, want]);
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "sticker" | "text" | "photo" | "comments" | "slip" | "tone">(null);
  const [clearing, setClearing] = useState(false);
  const [safety, setSafety] = useState<SafetyTarget | null>(null);
  const [people, setPeople] = useState<string[]>([]);
  const moving = useRef(false);

  // 내가 끌고 있는 동안 온 변경은 손을 뗀 뒤에 반영 (끌던 스티커가 튀지 않게)
  const refresh = useCallback(() => {
    if (!moving.current) reload(true);
  }, [reload]);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    const leave = api.joinBookPage(
      fam.id,
      want,
      { id: me.id, nickname: me.nickname },
      () => {
        if (t) clearTimeout(t); // 여러 변경이 한꺼번에 오면 한 번만 다시 읽음
        t = setTimeout(refresh, 120);
      },
      setPeople,
    );
    return () => {
      if (t) clearTimeout(t);
      leave();
    };
  }, [fam.id, want, me.id, me.nickname, refresh]);

  const go = (d: string) => {
    if (!data || data.day !== want || d > kstDate()) return; // 넘기는 중이면 기다림
    setSelected(null);
    setWant(d);
    window.history.replaceState(null, "", `/fam/${fam.id}/book/${d}`);
  };
  const swipe = useSwipe(!selected, (dir) => data && go(shiftDay(data.day, dir)));

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "페이지를 불러오지 못했어요."} onRetry={() => reload()} />;

  const { items, day } = data; // 새 날을 다 읽을 때까지 보던 장을 그대로 두고, 읽으면 넘김
  const now = items.find((i) => i.id === selected) ?? null;
  const mine = now?.author_id === me.id ? now : null;
  const today = kstDate();
  const patch = (id: string, p: Partial<BookItem>) => setData((d) => d && { ...d, items: d.items.map((i) => (i.id === id ? ({ ...i, ...p } as BookItem) : i)) });

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (e) {
      toast(errorMessage(e));
    }
    await reload(true);
  };

  const add = async (content: BookContent, size: number) => {
    setSheet(null);
    await run(async () => setSelected(await api.addBookItem(fam.id, day, { ...content, ...spot(items.length), size })));
  };
  /** 내가 붙인 것 고치기 */
  const change = (item: BookItem, content: BookContent) => {
    patch(item.id, content as Partial<BookItem>);
    run(() => api.editBookItem(item.id, content));
  };
  const clear = (list: BookItem[]) => {
    setSelected(null);
    run(async () => {
      for (const i of list) await api.removeBookItem(i.id);
    });
  };

  const move = (id: string, p: BookPlacement, done: boolean) => {
    moving.current = !done;
    patch(id, p);
    if (!done) return;
    run(() => api.moveBookItem(id, p));
  };

  return (
    <main className="overflow-x-clip px-5 pb-32">
      <FamThemeScope theme={fam.theme} />
      <TopBar back={`/fam/${fam.id}/book`} title={fam.name} className="relative -mx-5" />
      <WeekStrip day={day} today={today} days={items.length ? [...days, day] : days.filter((d) => d !== day)} onGo={go} />
      <p className="h-6 pt-1 text-center text-[12px] text-sub">{people.length ? `${people.join(", ")} 같이 보는 중` : ""}</p>
      <div {...swipe} className="mx-auto w-full touch-pan-y" style={{ maxWidth: "min(100%, 58dvh)" }}>
        <PageFlip day={day}>
          <BookPaper
            day={day}
            page={data}
            selected={selected}
            onSelect={setSelected}
            onMove={move}
            onRemove={(id) => {
              setSelected(null);
              run(() => api.removeBookItem(id));
            }}
            canRemove={(i) => i.author_id === me.id || fam.owner_id === me.id}
          />
        </PageFlip>
      </div>
      <p className="mt-4 h-5 text-center text-[13px] text-sub">{now ? `${now.author_name}님이 붙였어요` : items.length > 0 && "붙인 것을 누르면 하트와 댓글을 남길 수 있어요"}</p>

      <div className="dj-dock">
        <div role="toolbar" aria-label={now ? "고른 것" : "붙이기"}>
          {now ? (
            <>
              <Reaction on={now.my_reactions.includes("heart")} mark="♥" label="하트" count={now.hearts} onClick={() => run(() => api.toggleBookReaction(now.id, "heart"))} />
              <Reaction on={now.my_reactions.includes("sparkle")} mark="✦" label="반짝" count={now.sparkles} onClick={() => run(() => api.toggleBookReaction(now.id, "sparkle"))} />
              <Tool icon={<IconChat size={22} />} label={now.comments.length ? `댓글 ${now.comments.length}` : "댓글"} onClick={() => setSheet("comments")} />
              {mine?.kind === "photo" && mine.url && <Tool icon={<IconPalette size={22} />} label="필터" onClick={() => setSheet("tone")} />}
              {(mine?.kind === "text" || mine?.kind === "receipt") && <Tool icon={<b className="text-[17px] leading-[22px]">가</b>} label="고치기" onClick={() => setSheet(mine.kind === "text" ? "text" : "slip")} />}
              {now.author_id !== me.id && <Tool icon={<b className="text-[17px] leading-[22px]">!</b>} label="신고" onClick={() => setSafety({ userId: now.author_id, nickname: now.author_name, kind: "book_item", contentId: now.id })} />}
              {(mine || fam.owner_id === me.id) && (
                <Tool
                  icon={<IconTrash size={22} />}
                  label="지우기"
                  onClick={() => {
                    setSelected(null);
                    run(() => api.removeBookItem(now.id));
                  }}
                />
              )}
              <Tool icon={<IconCheck size={22} />} label="완료" onClick={() => setSelected(null)} />
            </>
          ) : (
            <>
              <Tool icon={<IconImage size={22} />} label="사진" onClick={() => setSheet("photo")} />
              <Tool icon={<IconChat size={22} />} label="메모·폴더" onClick={() => setSheet("text")} />
              <Tool icon={<Sparkle size={20} className="fill-current" />} label="스티커" onClick={() => setSheet("sticker")} />
              {day === today && <Tool icon={<IconReceipt size={22} />} label="영수증·티켓" onClick={() => setSheet("slip")} />}
              <Tool icon={<IconClose size={22} />} label="전체 삭제" disabled={!items.length} onClick={() => setClearing(true)} />
            </>
          )}
        </div>
      </div>

      <SafetyMenu target={safety} onClose={() => setSafety(null)} />
      <Sheet open={sheet === "sticker"} onClose={() => setSheet(null)}>
        <h3 className="mb-3 text-[20px] font-bold">스티커 붙이기</h3>
        <div className="pb-4">
          <StickerDrawer onPick={(sticker) => add({ kind: "sticker", sticker }, stickerSize(sticker))} />
        </div>
      </Sheet>
      <MemoSheet
        open={sheet === "text"}
        first={mine?.kind === "text" ? readMemo({ ...mine, style: mine.style ?? "spring" }) : null}
        onClose={() => setSheet(null)}
        onDone={(m) => {
          if (mine?.kind !== "text") return void add(memoContent(m), memoSize(m.style));
          setSheet(null);
          change(mine, memoContent(m));
        }}
      />
      <Sheet open={sheet === "slip"} onClose={() => setSheet(null)}>
        <SlipForm
          first={mine?.kind === "receipt" ? mine : null}
          me={me.nickname}
          day={day}
          onDone={(c) => {
            if (mine?.kind !== "receipt") return void add(c, c.form === "ticket" ? 0.7 : 0.42);
            setSheet(null);
            change(mine, c);
          }}
        />
      </Sheet>
      <ToneSheet
        open={sheet === "tone" && mine?.kind === "photo"}
        url={mine?.url ?? null}
        value={mine?.kind === "photo" && isTone(mine.tone) ? mine.tone : "none"}
        onPick={(tone) => mine?.kind === "photo" && change(mine, { kind: "photo", photo_id: mine.photo_id, aspect: mine.aspect, tone })}
        onClose={() => setSheet(null)}
      />
      <ClearSheet
        open={clearing}
        desc="지우면 되돌릴 수 없고, 달린 하트와 댓글도 같이 없어져요. 앨범의 사진은 그대로 있어요."
        onClose={() => setClearing(false)}
        choices={[
          { label: "내가 붙인 것만", danger: true, off: !items.some((i) => i.author_id === me.id), onClick: () => clear(items.filter((i) => i.author_id === me.id)) },
          ...(fam.owner_id === me.id ? [{ label: "멤버들 것까지 모두", danger: true, onClick: () => clear(items) }] : []),
        ]}
      />
      <Sheet open={sheet === "photo"} onClose={() => setSheet(null)}>
        <PhotoGrid onPick={(p) => add({ kind: "photo", photo_id: p.id, aspect: p.width / p.height }, p.width > p.height ? 0.5 : 0.38)} />
      </Sheet>
      <Sheet open={sheet === "comments" && !!now} onClose={() => setSheet(null)}>
        {now && (
          <Comments
            item={now}
            meId={me.id}
            run={run}
            onReport={(c) => {
              setSheet(null);
              setSafety({ userId: c.user_id, nickname: c.nickname, kind: "book_comment", contentId: c.id });
            }}
          />
        )}
      </Sheet>
    </main>
  );
}

const Reaction = ({ on, mark, label, count, onClick }: { on: boolean; mark: string; label: string; count: number; onClick: () => void }) => (
  <Tool aria-label={`${label} ${count}개`} aria-pressed={on} icon={<span className={cx("text-[20px] leading-[22px]", on ? "text-(--t-accent)" : "text-mute")}>{mark}</span>} label={count ? `${label} ${count}` : label} onClick={onClick} />
);

function SlipForm({ first, me, day, onDone }: { first: BookSlipContent | null; me: string; day: string; onDone: (c: BookSlipContent) => void }) {
  const { data, error } = useLoad(async () => first?.receipt ?? todayReceipt(me));
  const [form, setForm] = useState(readForm(first?.form));
  const [tint, setTint] = useState(readTint(first?.tint));
  return (
    <div className="pb-2">
      <FormTabs value={form} onChange={setForm} />
      <div className="my-3 flex min-h-[250px] items-center justify-center rounded-[3px] bg-ink/5 py-5">
        {data ? <SlipView slip={bookSlip(data, day)} form={form} tint={tint} width={form === "ticket" ? "300px" : "160px"} /> : <p className="text-[14px] text-sub">{error ?? "불러오는 중"}</p>}
      </div>
      <TintDots value={tint} onChange={setTint} />
      <Button className="mt-5" disabled={!data} onClick={() => data && onDone({ kind: "receipt", receipt: data, form, tint })}>
        {first ? "고치기" : "출력해서 붙이기"}
      </Button>
    </div>
  );
}

function PhotoGrid({ onPick }: { onPick: (p: Photo) => void }) {
  const { data, loading } = useLoad(() => api.listPhotos());
  return (
    <div className="pb-2">
      <h3 className="text-[20px] font-bold">사진 붙이기</h3>
      <p className="mt-1 mb-4 text-[14px] text-sub">붙인 사진은 이 팸 멤버가 모두 볼 수 있어요</p>
      {loading ? (
        <Loading />
      ) : data?.length ? (
        <div className="grid max-h-[46dvh] grid-cols-3 gap-2 overflow-y-auto">
          {data.map((p) => (
            <button key={p.id} aria-label={`${p.people.map((x) => x.nickname).join(", ")} 사진 붙이기`} onClick={() => onPick(p)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="aspect-[3/4] w-full rounded-[10px] object-cover" />
            </button>
          ))}
        </div>
      ) : (
        <p className="py-6 text-center text-[14px] text-sub">앨범이 비어 있어요</p>
      )}
      <Button className="mt-4" variant="glass" href="/booth">
        새로 찍기
      </Button>
    </div>
  );
}

function Comments({
  item,
  meId,
  run,
  onReport,
}: {
  item: BookItem;
  meId: string;
  run: (fn: () => Promise<unknown>) => Promise<void>;
  onReport: (c: BookComment) => void;
}) {
  const [body, setBody] = useState("");
  const send = async () => {
    if (!body.trim()) return;
    const text = body;
    setBody("");
    await run(() => api.addBookComment(item.id, text));
  };
  return (
    <div className="pb-2">
      <h3 className="text-[20px] font-bold">댓글</h3>
      <ul className="mt-3 max-h-[40dvh] space-y-3 overflow-y-auto">
        {item.comments.length === 0 && <li className="py-4 text-center text-[14px] text-sub">첫 댓글을 남겨 보세요</li>}
        {item.comments.map((c) => (
          <li key={c.id} className="flex items-start gap-2 text-[15px]">
            <b className="shrink-0">{c.nickname}</b>
            <span className="min-w-0 flex-1 break-words">{c.body}</span>
            {c.user_id !== meId && (
              <button onClick={() => onReport(c)} className="shrink-0 px-1 text-[12px] text-sub underline">
                신고
              </button>
            )}
            {c.user_id === meId && (
              <button onClick={() => run(() => api.removeBookComment(c.id))} className="shrink-0 px-1 text-[12px] text-sub underline">
                지우기
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex gap-2">
        <input
          aria-label="댓글 쓰기"
          value={body}
          maxLength={100}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && send()}
          placeholder="짧게 한마디"
          className="field h-12 min-w-0 flex-1 px-1 text-[16px] outline-none "
        />
        <button onClick={send} disabled={!body.trim()} className="grad-primary h-12 px-5 text-[14px] font-bold disabled:opacity-40">
          보내기
        </button>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <PageLoader />
    </Suspense>
  );
}
