"use client";

// 포카 바인더: 받은 명함(친구)과 내가 만든 포카를 모아 보기. 많이 맞댈수록 테두리 등급이 오름

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CARD_TIERS, cardTier } from "@pairy/shared";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/hooks";
import { BINDER_COVERS, type BinderCover } from "@/lib/binder";
import type { BinderCard } from "@/lib/types";
import { Button, ErrorState, Loading, Sheet, TopBar, cx } from "@/components/ui";
import { BinderBook } from "@/components/BinderBook";
import { PochaCard, PochaFront } from "@/components/PochaCard";

const COVER_KEY = "pairy-binder-cover";
const readCover = (): BinderCover => {
  try {
    const v = localStorage.getItem(COVER_KEY) ?? "";
    return v in BINDER_COVERS ? (v as BinderCover) : "leather";
  } catch {
    return "leather";
  }
};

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
  const [cover, setCover] = useState<BinderCover>(readCover);
  const pickCover = (c: BinderCover) => {
    setCover(c);
    try {
      localStorage.setItem(COVER_KEY, c);
    } catch {
      /* 저장이 안 되면 이번만 */
    }
  };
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
      ) : (
        <>
          <div className="-mx-2">
            <BinderBook
              key={tab}
              cover={cover}
              fresh={tab === "mine" ? made : got}
              items={
                tab === "friends"
                  ? data.cards.map((c) => ({
                      id: c.card.id,
                      wide: false,
                      node: (
                        <button onClick={() => setOpen(c)} aria-label={`${c.card.nickname} 명함, ${c.meet_count}번 맞댐`} className="block w-full active:opacity-80">
                          <PochaFront card={c.card} edge={cardTier(c.meet_count).id} />
                        </button>
                      ),
                    }))
                  : data.mine.map((p) => ({
                      id: p.id,
                      wide: p.width > p.height,
                      node: (
                        <Link href={`/photo/${p.id}`} className="block">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.url} alt="내가 만든 포카" className="w-full rounded-[4px]" style={{ aspectRatio: p.width / p.height }} />
                        </Link>
                      ),
                    }))
              }
            />
          </div>
          {!(tab === "friends" ? data.cards : data.mine).length && (
            <p className="mt-5 text-center text-[15px]">
              {tab === "friends" ? "친구 키링과 맞대면 명함이 여기에 꽂혀요" : "포카를 만들면 여기에 꽂혀요"}
              <Button size="md" className="mt-3 flex" href={tab === "friends" ? "/nfc" : "/booth/pocha"}>
                {tab === "friends" ? "NFC로 받기" : "포카 만들기"}
              </Button>
            </p>
          )}
          <h2 className="mt-6 mb-2 text-[15px] font-bold">바인더 커버</h2>
          <div role="radiogroup" aria-label="바인더 커버" className="grid grid-cols-4 gap-2">
            {(Object.keys(BINDER_COVERS) as BinderCover[]).map((c) => (
              <button key={c} role="radio" aria-checked={cover === c} onClick={() => pickCover(c)} className={cx("rounded-[14px] p-1.5 text-[12px]", cover === c ? "font-bold ring-2 ring-(--t-accent)" : "text-sub")}>
                <span className="block h-14 rounded-[9px] ring-1 ring-ink/10" style={{ background: BINDER_COVERS[c].swatch }} />
                <span className="mt-1.5 block">{BINDER_COVERS[c].label}</span>
              </button>
            ))}
          </div>
          {tab === "friends" && <p className="mt-5 text-center text-[13px] text-sub">{CARD_TIERS.filter((t) => t.min).map((t) => `${t.min}번 ${t.label}`).join(" · ")}</p>}
        </>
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
