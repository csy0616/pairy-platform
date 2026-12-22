"use client";

// 포카 바인더: 받은 명함(친구)과 내가 만든 포카를 모아 보기. 많이 맞댈수록 테두리 등급이 오름

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CARD_TIERS, cardTier } from "@pairy/shared";
import { api } from "@/lib/api";
import { vibrate } from "@/lib/device";
import { useLoad } from "@/lib/hooks";
import { reducedMotion, sfx } from "@/lib/sfx";
import type { BinderCard } from "@/lib/types";
import { Button, Empty, ErrorState, Loading, Sheet, TopBar, cx } from "@/components/ui";
import { PochaCard, PochaFront } from "@/components/PochaCard";

/** 비닐 포켓. fresh 면 카드가 날아와 위에서 쏙 들어감 */
function Pocket({ fresh, children }: { fresh: boolean; children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = card.current;
    if (!fresh || !el) return;
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    el.style.setProperty("--dx", `${window.innerWidth / 2 - r.left - r.width / 2}px`);
    el.style.setProperty("--dy", `${window.innerHeight * 0.42 - r.top - r.height / 2}px`);
    if (reducedMotion()) return;
    const t = setTimeout(() => {
      sfx.snap();
      vibrate(45);
    }, 1170);
    return () => clearTimeout(t);
  }, [fresh]);
  return (
    <div className="pocket">
      <div ref={card} className="pocket-card" data-new={fresh || undefined}>
        {children}
      </div>
      <span aria-hidden className="pocket-film" />
    </div>
  );
}

/** 링 바인더 한 장 */
const Page = ({ children }: { children: ReactNode }) => (
  <div className="binder-page">
    {["12%", "50%", "88%"].map((top) => (
      <span key={top} aria-hidden className="binder-ring" style={{ top: `calc(${top} - 6px)` }} />
    ))}
    {children}
  </div>
);

export default function BinderPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Binder />
    </Suspense>
  );
}

//   /binder?new=<사진 id>    방금 만든 포카 · 학생증이 포켓에 들어감
//   /binder?got=<친구 id>    방금 받은 명함이 들어감
function Binder() {
  const sp = useSearchParams();
  const made = sp.get("new");
  const got = sp.get("got");
  const [tab, setTab] = useState<"friends" | "mine">(made ? "mine" : "friends");
  const [open, setOpen] = useState<BinderCard | null>(null);
  const { data, error, loading, reload } = useLoad(async () => {
    const [cards, mine] = await Promise.all([api.listBinder(), api.listPhotos(["pocha", "student"])]);
    return { cards, mine };
  });
  const tier = open ? cardTier(open.meet_count) : null;

  return (
    <main className="px-5 pb-6">
      <TopBar back title="포카 바인더" className="-mx-5" />
      <div role="tablist" className="glass mx-auto mb-5 flex w-fit rounded-full p-1">
        {(["friends", "mine"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cx("h-9 rounded-full px-5 text-[14px] font-bold", tab === t ? "grad-primary" : "text-sub")}
          >
            {t === "friends" ? "받은 명함" : "내가 만든 포카"}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState message={error ?? "바인더를 불러오지 못했어요."} onRetry={() => reload()} />
      ) : tab === "friends" ? (
        data.cards.length ? (
          <>
            <Page>
              <div className="grid grid-cols-3 gap-2.5">
                {data.cards.map((c) => (
                  <button key={c.card.id} onClick={() => setOpen(c)} className="text-center active:opacity-80">
                    <Pocket fresh={got === c.card.id}>
                      <PochaFront card={c.card} edge={cardTier(c.meet_count).id} />
                    </Pocket>
                    <span className="mt-1.5 block text-[12px] text-sub">{c.meet_count}번 맞댐</span>
                  </button>
                ))}
              </div>
            </Page>
            <p className="mt-6 text-center text-[12px] text-sub">
              {CARD_TIERS.filter((t) => t.min)
                .map((t) => `${t.min}번 ${t.label}`)
                .join(" · ")}
            </p>
          </>
        ) : (
          <Empty
            title="아직 받은 명함이 없어요"
            desc="친구 키링과 맞대면 명함이 여기에 모여요"
            action={
              <Button size="md" href="/nfc">
                NFC로 받기
              </Button>
            }
          />
        )
      ) : data.mine.length ? (
        <Page>
          <div className="grid grid-cols-3 items-start gap-2.5">
            {data.mine.map((p) => (
              <Link key={p.id} href={`/photo/${p.id}`} className={p.width > p.height ? "col-span-2" : ""}>
                <Pocket fresh={made === p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt="내가 만든 포카" className="w-full rounded-[5px]" style={{ aspectRatio: p.width / p.height }} />
                </Pocket>
              </Link>
            ))}
          </div>
        </Page>
      ) : (
        <Empty
          title="아직 만든 포카가 없어요"
          desc="사진을 고르고 프레임만 고르면 돼요"
          action={
            <Button size="md" href="/booth/pocha">
              포카 만들기
            </Button>
          }
        />
      )}

      <Sheet open={!!open} onClose={() => setOpen(null)}>
        {open && tier && (
          <div className="pb-2 text-center">
            <PochaCard card={open.card} edge={tier.id} className="mx-auto max-w-[230px]" />
            <p className="mt-5 text-[16px] font-bold">
              {open.meet_count}번 맞댐 · {tier.label}
            </p>
            <p className="mt-1 text-[13px] text-sub">{tier.next ? `${tier.left}번 더 맞대면 ${tier.next.label} 테두리` : "가장 높은 등급이에요"}</p>
            <div className="mt-5 flex gap-2">
              <Button variant="glass" className="flex-1" href={`/card/${open.card.friend_code}`}>
                명함 보기
              </Button>
              <Button className="flex-1" href={`/booth?with=${open.card.friend_code}`}>
                같이 찍기
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </main>
  );
}
