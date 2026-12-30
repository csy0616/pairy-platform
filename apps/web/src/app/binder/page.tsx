"use client";

// 바인더: 받은 명함(친구), 내가 만든 포카, 영수증과 티켓을 모아 보기. 많이 맞댈수록 테두리 등급이 오름

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CARD_TIERS, cardTier } from "@pairy/shared";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/hooks";
import { BINDER_COVERS, useBinderCover, type BinderCover } from "@/lib/binder";
import type { BinderCard } from "@/lib/types";
import { Button, ErrorState, Loading, Sheet, cx } from "@/components/ui";
import { SectionTabs } from "@/components/SectionTabs";
import { BinderBook } from "@/components/BinderBook";
import { PochaCard, PochaFront } from "@/components/PochaCard";

const TABS = { friends: "명함", mine: "포카", strip: "스티커사진", slip: "영수증" } as const;
type Tab = keyof typeof TABS;

export default function BinderPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Binder />
    </Suspense>
  );
}

//   /binder?new=<사진 id>    방금 만든 포카 · 학생증이 포켓에 들어감
//   /binder?slip=<사진 id>   방금 넣은 영수증 · 티켓
//   /binder?strip=<사진 id>  방금 끼운 스티커사진 · 증명사진
//   /binder?got=<친구 id>    방금 받은 명함이 들어감
function Binder() {
  const sp = useSearchParams();
  const made = sp.get("new");
  const got = sp.get("got");
  const slip = sp.get("slip");
  const strip = sp.get("strip");
  const [tab, setTab] = useState<Tab>(made ? "mine" : strip ? "strip" : slip ? "slip" : "friends");
  const [open, setOpen] = useState<BinderCard | null>(null);
  const [cover, pickCover] = useBinderCover();
  const { data, error, loading, reload } = useLoad(async () => {
    const [cards, mine, slips, strips] = await Promise.all([api.listBinder(), api.listPhotos(["pocha", "student"]), api.listPhotos(["receipt"]), api.listBinderPhotos()]);
    return { cards, mine, slips, strips };
  });
  const tier = open ? cardTier(open.meet_count) : null;

  return (
    <main className="px-5 pb-6">
      <SectionTabs section="album" current="/binder" />
      <div className="mx-auto mt-2 mb-5 flex w-fit gap-1.5">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
            className={cx("key-sm h-11 px-3.5 text-[14px] font-semibold whitespace-nowrap", tab === t ? "grad-primary key-down" : "key")}
          >
            {TABS[t]}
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
              fresh={{ friends: got, mine: made, strip, slip }[tab]}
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
                  : { mine: data.mine, strip: data.strips, slip: data.slips }[tab].map((p) => ({
                      id: p.id,
                      wide: p.width > p.height,
                      node: (
                        <Link href={`/photo/${p.id}`} className="block">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.url} alt={tab === "mine" ? "내가 만든 포카" : tab === "strip" ? "스티커사진" : p.width > p.height ? "티켓" : "영수증"} className="mx-auto max-w-full rounded-[4px] object-contain" style={tab !== "mine" && p.width <= p.height ? { aspectRatio: "55/85", width: "100%" } : { width: "100%", aspectRatio: p.width / p.height }} />
                        </Link>
                      ),
                    }))
              }
            />
          </div>
          {tab === "slip" && (
            <div className="mt-5">
              {!data.slips.length && <p className="mb-3 text-center text-[15px]">영수증을 바인더에 넣으면 여기에 꽂혀요</p>}
              <Button size="md" href="/receipt">
                오늘의 영수증 뽑기
              </Button>
            </div>
          )}
          {tab === "strip" && (
            <div className="mt-5">
              {!data.strips.length && <p className="mb-3 text-center text-[15px] break-keep">앨범 사진에서 &ldquo;바인더에 끼우기&rdquo;를 누르면 여기에 꽂혀요</p>}
              <div className="grid grid-cols-2 gap-2.5">
                <Button size="md" href="/photos">
                  앨범에서 고르기
                </Button>
                <Button size="md" variant="glass" href="/booth">
                  새로 찍기
                </Button>
              </div>
            </div>
          )}
          {tab === "slip" || tab === "strip" ? null : tab === "mine" ? (
            <div className="mt-5">
              {!data.mine.length && <p className="mb-3 text-center text-[15px]">포카를 만들면 여기에 꽂혀요</p>}
              <div className="grid grid-cols-2 gap-2.5">
                <Button size="md" href="/booth/pocha">
                  포카 만들기
                </Button>
                <Button size="md" variant="glass" href="/booth/pocha/id-card">
                  학생증 만들기
                </Button>
              </div>
            </div>
          ) : (
            !data.cards.length && (
              <div className="mt-5 text-center text-[15px]">
                친구 키링과 맞대면 명함이 여기에 꽂혀요
                <Button size="md" className="mt-3 flex" href="/nfc">
                  NFC로 받기
                </Button>
              </div>
            )
          )}
          <h2 className="mt-6 mb-2 text-[15px] font-bold">바인더 커버</h2>
          <div role="radiogroup" aria-label="바인더 커버" className="grid grid-cols-4 gap-2">
            {(Object.keys(BINDER_COVERS) as BinderCover[]).map((c) => (
              <button key={c} role="radio" aria-checked={cover === c} onClick={() => pickCover(c)} className={cx("rounded-[4px] p-1.5 text-[12px]", cover === c ? "font-bold ring-2 ring-(--t-accent)" : "text-sub")}>
                <span className="block h-14 rounded-[9px] ring-1 ring-ink/10" style={{ background: BINDER_COVERS[c].swatch }} />
                <span className="mt-1.5 block">{BINDER_COVERS[c].label}</span>
              </button>
            ))}
          </div>
          {tab === "friends" && <p className="mt-5 text-center text-[13px] text-sub">{CARD_TIERS.filter((t) => t.min).map((t) => `${t.min}번 ${t.label}`).join(", ")}</p>}
        </>
      )}

      <Sheet open={!!open} onClose={() => setOpen(null)}>
        {open && tier && (
          <div className="pb-2 text-center">
            <PochaCard card={open.card} edge={tier.id} className="mx-auto max-w-[230px]" />
            <p className="mt-5 text-[16px] font-bold">
              {open.meet_count}번 맞댐, {tier.label}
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
