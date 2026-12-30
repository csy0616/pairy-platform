"use client";

// 스티커북 한 페이지: 멤버들이 동시에 붙이고 옮김. 움직임은 손을 뗄 때 저장하고, 다른 멤버 화면에는 실시간으로 반영

import { useParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { dayLabel, kstDate, shiftDay } from "@/lib/date";
import { errorMessage } from "@/lib/errors";
import { n } from "@/lib/format";
import { useLoad } from "@/lib/hooks";
import { buildReceipt } from "@/lib/receipt";
import { SafetyMenu, type SafetyTarget } from "@/components/SafetyMenu";
import type { BookComment, BookContent, BookItem, BookPlacement, Fam, Photo, Profile } from "@/lib/types";
import { Button, ErrorState, Loading, Sheet, TopBar, cx, useToast } from "@/components/ui";
import { IconCamera, IconChat, IconChevron, IconBack, IconReceipt, Sparkle } from "@/components/icons";
import { FamThemeScope } from "@/components/ThemeRuntime";
import { DecoBoard } from "@/components/booth/DecoBoard";
import { stickerSize } from "@/lib/stickers";
import { StickerDrawer } from "@/components/booth/DecoTools";
import { BookItemView, NOTE_COLORS, bookItemLabel } from "@/components/book/BookItemView";

const ASPECT = 3 / 4.2;
const spot = (i: number) => ({ x: 0.5 + ((i % 3) - 1) * 0.16, y: 0.45 + ((i % 4) - 1.5) * 0.09, rotation: ((i * 53) % 16) - 8 });

function PageLoader() {
  const { id, day } = useParams<{ id: string; day: string }>();
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(day) && day <= kstDate();
  const { data, error, loading, reload } = useLoad(async () => {
    const [f, me] = await Promise.all([api.getFam(id), api.getMe()]);
    return { fam: f.fam, me };
  }, [id]);
  if (!valid) return <ErrorState message="아직 없는 페이지예요." />;
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "스티커북을 불러오지 못했어요."} onRetry={() => reload()} />;
  return <BookPageView key={day} day={day} {...data} />;
}

function BookPageView({ fam, me, day }: { fam: Fam; me: Profile; day: string }) {
  const router = useRouter();
  const toast = useToast();
  const { data, setData, error, loading, reload } = useLoad(() => api.getBookPage(fam.id, day), [fam.id, day]);
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "sticker" | "text" | "photo" | "comments">(null);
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
      day,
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
  }, [fam.id, day, me.id, me.nickname, refresh]);

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "페이지를 불러오지 못했어요."} onRetry={() => reload()} />;

  const { items } = data;
  const now = items.find((i) => i.id === selected) ?? null;
  const today = kstDate();
  const go = (d: string) => router.replace(`/fam/${fam.id}/book/${d}`);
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
  const addReceipt = async () => {
    const r = buildReceipt(await api.getReceipt());
    await add({ kind: "receipt", receipt: { nickname: me.nickname, steps: r.steps, km: Number(((r.steps * 0.72) / 1000).toFixed(2)), points: r.total } }, 0.36);
  };

  const move = (id: string, p: BookPlacement, done: boolean) => {
    moving.current = !done;
    patch(id, p);
    if (!done) return;
    run(() => api.moveBookItem(id, p));
  };

  return (
    <main className="px-5 pb-6">
      <FamThemeScope theme={fam.theme} />
      <TopBar back={`/fam/${fam.id}/book`} title={fam.name} className="-mx-5" />

      <div className="flex items-center justify-between">
        <button aria-label="전날" onClick={() => go(shiftDay(day, -1))} className="glass flex size-11 items-center justify-center rounded-full">
          <IconBack size={20} />
        </button>
        <div className="text-center">
          <h1 className="text-[18px] font-bold">{dayLabel(day)}</h1>
          <p className="h-5 text-[12px] text-sub">{people.length ? `${people.join(", ")} 같이 보는 중` : ""}</p>
        </div>
        <button aria-label="다음 날" disabled={day >= today} onClick={() => go(shiftDay(day, 1))} className="glass flex size-11 items-center justify-center rounded-full disabled:opacity-30">
          <IconChevron size={20} />
        </button>
      </div>

      <DecoBoard
        className="mt-3 rounded-[18px] shadow-[0_14px_34px_-20px_rgb(0_0_0/0.5)]"
        items={items}
        aspect={ASPECT}
        selected={selected}
        onSelect={setSelected}
        onMove={move}
        onRemove={(id) => {
          setSelected(null);
          run(() => api.removeBookItem(id));
        }}
        canRemove={(i) => i.author_id === me.id || fam.owner_id === me.id}
        render={(i) => <BookItemView item={i} />}
        label={bookItemLabel}
        background={
          <div className="pointer-events-none absolute inset-0 bg-[#fffdf9] [background-image:linear-gradient(#efe6ea_1px,transparent_1px),linear-gradient(90deg,#efe6ea_1px,transparent_1px)] [background-size:6.25cqw_6.25cqw]">
            <p className="px-[6%] pt-[5%] text-[5cqw] font-bold text-[#1f1a22]">{fam.name}의 하루</p>
            <p className="px-[6%] text-[3.4cqw] text-[#6b6170]">
              {data.steps > 0 && `함께 ${n(data.steps)}걸음`}
              {data.meets.length > 0 && ` · ${data.meets.map((m) => m.join("♥")).join(", ")} 맞대기`}
            </p>
            {items.length === 0 && <p className="absolute inset-x-0 top-[46%] text-center text-[4cqw] text-[#8c8290]">아래에서 사진이나 스티커를 붙여 보세요</p>}
          </div>
        }
      />

      {now ? (
        <div className="glass mt-3 flex h-14 items-center gap-1 rounded-full pr-2 pl-4">
          <span className="min-w-0 flex-1 truncate text-[13px] text-sub">{now.author_name}님이 붙였어요</span>
          <ReactionButton on={now.my_reactions.includes("heart")} label="하트" count={now.hearts} onClick={() => run(() => api.toggleBookReaction(now.id, "heart"))}>
            ♥
          </ReactionButton>
          <ReactionButton on={now.my_reactions.includes("sparkle")} label="반짝" count={now.sparkles} onClick={() => run(() => api.toggleBookReaction(now.id, "sparkle"))}>
            ✦
          </ReactionButton>
          {now.author_id !== me.id && (
            <button onClick={() => setSafety({ userId: now.author_id, nickname: now.author_name, kind: "book_item", contentId: now.id })} className="h-10 px-2 text-[13px] text-sub underline">
              신고
            </button>
          )}
          <button onClick={() => setSheet("comments")} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-bold">
            <IconChat size={18} /> {now.comments.length || "댓글"}
          </button>
        </div>
      ) : (
        <p className="mt-3 flex h-14 items-center justify-center text-[13px] text-sub">붙인 것을 누르면 하트와 댓글을 남길 수 있어요</p>
      )}

      <div className="mt-2 grid grid-cols-4 gap-2">
        <Tool label="사진" icon={<IconCamera size={22} />} onClick={() => setSheet("photo")} />
        <Tool label="메모" icon={<IconChat size={22} />} onClick={() => setSheet("text")} />
        <Tool label="스티커" icon={<Sparkle size={20} className="fill-current" />} onClick={() => setSheet("sticker")} />
        <Tool label="영수증" icon={<IconReceipt size={22} />} onClick={addReceipt} disabled={day !== today} />
      </div>

      <SafetyMenu target={safety} onClose={() => setSafety(null)} />
      <Sheet open={sheet === "sticker"} onClose={() => setSheet(null)}>
        <h3 className="mb-3 text-[20px] font-bold">스티커 붙이기</h3>
        <div className="pb-4">
          <StickerDrawer onPick={(sticker) => add({ kind: "sticker", sticker }, stickerSize(sticker))} />
        </div>
      </Sheet>
      <Sheet open={sheet === "text"} onClose={() => setSheet(null)}>
        <NoteForm onAdd={(text, color) => add({ kind: "text", text, color }, 0.4)} />
      </Sheet>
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

function ReactionButton({ on, label, count, onClick, children }: { on: boolean; label: string; count: number; onClick: () => void; children: React.ReactNode }) {
  return (
    <button aria-label={`${label} ${count}개`} aria-pressed={on} onClick={onClick} className={cx("flex h-10 items-center gap-1 rounded-full px-3 text-[15px] font-bold", on ? "bg-lilac text-violet" : "text-sub")}>
      <span aria-hidden>{children}</span>
      {count > 0 && <span className="text-[13px] tabular-nums">{count}</span>}
    </button>
  );
}

function Tool({ label, icon, onClick, disabled }: { label: string; icon: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className="glass flex h-16 flex-col items-center justify-center gap-1 rounded-[18px] text-[12px] font-bold disabled:opacity-40">
      {icon}
      {label}
    </button>
  );
}

function NoteForm({ onAdd }: { onAdd: (text: string, color: string) => void }) {
  const [text, setText] = useState("");
  const [color, setColor] = useState(NOTE_COLORS[0]);
  return (
    <div className="pb-2">
      <h3 className="mb-3 text-[20px] font-bold">메모 붙이기</h3>
      <textarea
        aria-label="메모"
        value={text}
        maxLength={100}
        rows={3}
        onChange={(e) => setText(e.target.value)}
        placeholder="100자까지"
        className="w-full resize-none rounded-[16px] p-4 text-[16px] font-semibold text-[#1f1a22] outline-none focus:ring-2 focus:ring-(--t-accent)"
        style={{ background: color }}
      />
      <div className="mt-3 flex gap-2.5">
        {NOTE_COLORS.map((c, i) => (
          <button key={c} aria-label={`메모지 색 ${i + 1}`} aria-pressed={color === c} onClick={() => setColor(c)} className={cx("size-9 rounded-full ring-1 ring-ink/20", color === c && "ring-[3px] ring-(--t-accent)")} style={{ background: c }} />
        ))}
      </div>
      <Button className="mt-5" disabled={!text.trim()} onClick={() => onAdd(text.trim(), color)}>
        붙이기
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
          className="h-12 min-w-0 flex-1 rounded-full bg-ink/5 px-4 text-[16px] outline-none focus:ring-2 focus:ring-(--t-accent)"
        />
        <button onClick={send} disabled={!body.trim()} className="grad-primary h-12 rounded-full px-5 text-[14px] font-bold disabled:opacity-40">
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
