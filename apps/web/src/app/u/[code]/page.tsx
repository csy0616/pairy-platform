"use client";

// 프로필: 사진 · 소개 · 숫자 · 사진 모음 / 작품
//   /u/<친구 번호>          내 번호면 바로 편집할 수 있는 내 프로필
//   /u/<친구 번호>?tab=work  작품부터

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api } from "@/lib/api";
import { n } from "@/lib/format";
import { useLoad } from "@/lib/hooks";
import { usePeople } from "@/lib/people";
import { splitStack } from "@/lib/portfolio";
import type { Friend, Post, PostKind, SocialProfile } from "@/lib/types";
import { Avatar, Button, Empty, ErrorState, Loading, Sheet, TopBar, cx } from "@/components/ui";
import { IconCamera, IconMore, IconPlus } from "@/components/icons";
import { SafetyMenu, type SafetyTarget } from "@/components/SafetyMenu";
import { AvatarEditor } from "@/components/social/AvatarEditor";
import { FriendNoteSheet } from "@/components/social/FriendNoteSheet";
import { PostCard } from "@/components/social/PostCard";

function Loader() {
  const { code } = useParams<{ code: string }>();
  const { data, error, loading, reload } = useLoad(async () => {
    const [profile, me, friends] = await Promise.all([api.getProfile((code ?? "").toUpperCase()), api.getMe(), api.listFriends()]);
    return { profile, me, friend: friends.find((f) => f.friend_id === profile?.card.id && f.status === "accepted") ?? null };
  }, [code]);
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "프로필을 불러오지 못했어요."} onRetry={() => reload()} />;
  if (!data.profile) return <ErrorState message="이 프로필을 볼 수 없어요." />;
  return <View key={data.profile.card.id} profile={data.profile} myId={data.me.id} friend={data.friend} reload={() => reload(true)} />;
}

function View({ profile, myId, friend, reload }: { profile: SocialProfile; myId: string; friend: Friend | null; reload: () => void }) {
  const { card, stats, is_me } = profile;
  const tabParam = useSearchParams().get("tab");
  const [tab, setTab] = useState<PostKind>(tabParam === "work" || profile.purpose === "portfolio" ? "work" : "feed");
  const [open, setOpen] = useState<Post | null>(null);
  const [editing, setEditing] = useState<{ id: string; nickname: string } | null>(null);
  const [safety, setSafety] = useState<SafetyTarget | null>(null);
  const note = usePeople().get(card.id);
  const posts = profile.posts.filter((p) => p.kind === tab);

  return (
    <main className="px-5 pb-8">
      <TopBar
        back
        title={card.handle ? `@${card.handle}` : card.nickname}
        className="-mx-5"
        right={
          is_me ? (
            <Link href="/my" className="px-2 text-[15px] font-bold text-violet">
              설정
            </Link>
          ) : (
            <button aria-label="신고 또는 차단" onClick={() => setSafety({ userId: card.id, nickname: card.nickname, kind: "user" })} className="flex size-11 items-center justify-center">
              <IconMore />
            </button>
          )
        }
      />

      <header className="flex items-center gap-5 pt-2">
        {is_me ? <AvatarEditor id={card.id} name={card.nickname} /> : <Avatar name={card.nickname} id={card.id} size={92} />}
        <dl className="grid flex-1 grid-cols-3 text-center">
          {(
            [
              ["게시물", stats.posts],
              ["친구", stats.friends],
              ["맞대기", stats.meets],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse">
              <dt className="text-[13px] text-sub">{k}</dt>
              <dd className="text-[20px] font-bold tabular-nums">{n(v)}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="mt-4">
        <h1 className="text-[19px] font-bold">
          {note?.alias ?? card.nickname}
          {note?.alias && <span className="ml-2 text-[14px] font-normal text-sub">{card.nickname}</span>}
        </h1>
        {card.affiliation && <p className="mt-0.5 text-[14px] text-sub">{card.affiliation}</p>}
        {card.bio && <p className="mt-2 text-[15px] leading-relaxed break-keep">{card.bio}</p>}
        {card.tags.length > 0 && <p className="mt-1.5 text-[14px] text-violet">{card.tags.map((t) => `#${t}`).join(" ")}</p>}
        {note?.memo && (
          <button onClick={() => setEditing({ id: card.id, nickname: card.nickname })} className="mt-3 block w-full rounded-[3px] bg-ink/5 px-3.5 py-2.5 text-left text-[14px] leading-snug whitespace-pre-wrap">
            <span className="block text-[12px] text-sub">나만 보는 메모</span>
            {note.memo}
          </button>
        )}
      </section>

      <div className="mt-4 flex gap-2">
        {is_me ? (
          <>
            <Button size="md" variant="glass" className="flex-1 px-2" href="/card/edit">
              프로필 편집
            </Button>
            <Button size="md" variant="glass" className="flex-1 px-2" href="/card">
              내 명함
            </Button>
          </>
        ) : friend ? (
          <>
            <Button size="md" className="flex-1 px-2" href={`/booth?with=${card.friend_code}`}>
              <IconCamera size={18} /> 같이 찍기
            </Button>
            <Button size="md" variant="glass" className="flex-1 px-2" onClick={() => setEditing({ id: card.id, nickname: card.nickname })}>
              연락처 편집
            </Button>
          </>
        ) : (
          <Button size="md" className="flex-1" href={`/card/${card.friend_code}`}>
            명함 보고 친구 추가
          </Button>
        )}
      </div>

      <div role="tablist" className="mt-6 flex border-b border-ink/10">
        {(["feed", "work"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx("h-12 flex-1 border-b-2 text-[15px] font-bold", tab === t ? "border-(--t-accent)" : "border-transparent text-sub")}>
            {t === "feed" ? "피드" : "포트폴리오"}
          </button>
        ))}
      </div>

      {tab === "work" && (posts.length > 0 || is_me) && (
        // 작품은 잘리지 않게 한 줄에 하나씩, 장식 없이
        <div className="space-y-9 pt-6">
          {is_me && (
            <Button variant="glass" href="/post/new?kind=work">
              <IconPlus size={20} /> 작품 올리기
            </Button>
          )}
          {posts.map((p) => {
            const { text, stack } = splitStack(p.caption);
            return (
              <button key={p.id} onClick={() => setOpen(p)} className="block w-full text-left">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.photos[0]?.url} alt="" loading="lazy" className="w-full border border-ink/15 bg-ink/5" style={{ aspectRatio: p.photos[0] ? p.photos[0].width / p.photos[0].height : 1.6 }} />
                <span className="mt-3 block text-[18px] leading-snug font-bold">{p.title}</span>
                {text && <span className="mt-1 line-clamp-2 block text-[14px] leading-relaxed text-ink-2">{text}</span>}
                {stack.length > 0 && <span className="mt-1.5 block text-[13px] text-sub">{stack.join(", ")}</span>}
              </button>
            );
          })}
        </div>
      )}
      {posts.length || is_me ? (
        <div className={cx("-mx-5 grid gap-[3px] pt-[3px]", tab === "feed" ? "grid-cols-3" : "hidden")}>
          {is_me && (
            <Link href={`/post/new?kind=${tab}`} className="flex aspect-square flex-col items-center justify-center gap-1 bg-ink/5 text-[13px] font-bold text-sub">
              <IconPlus size={26} />
              {tab === "feed" ? "글 올리기" : "작품 올리기"}
            </Link>
          )}
          {posts.map((p) => (
            <button key={p.id} onClick={() => setOpen(p)} className="relative aspect-square overflow-hidden bg-ink/5 active:opacity-80">
              {p.photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.photos[0].url} alt={p.title ?? p.caption ?? "사진"} loading="lazy" className="size-full object-cover" />
              ) : (
                <span className="glass flex size-full items-center p-2.5 text-left">
                  <span className="line-clamp-5 text-[12.5px] leading-snug font-medium break-keep whitespace-pre-wrap">{p.caption}</span>
                </span>
              )}
              {p.photos.length > 1 && <span className="absolute top-1.5 right-1.5 rounded-full bg-[#1f1a22]/65 px-1.5 py-0.5 text-[11px] leading-none font-bold text-[#fff]">{p.photos.length}</span>}
              {p.title && <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-[#1f1a22]/70 to-transparent px-3 pt-8 pb-2.5 text-left text-[14px] font-bold text-[#fff]">{p.title}</span>}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-5">
          <Empty title={tab === "feed" ? "아직 올린 글이 없어요" : "아직 올린 작품이 없어요"} desc={friend ? undefined : "친구가 되면 친구 공개 글도 볼 수 있어요"} />
        </div>
      )}

      <Sheet open={!!open} onClose={() => setOpen(null)} className="px-2 pt-2">
        {open && (
          <div className="max-h-[80dvh] overflow-y-auto pb-2">
            <PostCard key={open.id} post={open} myId={myId} onOpenProfile={false} onGone={() => (setOpen(null), reload())} />
          </div>
        )}
      </Sheet>
      <FriendNoteSheet target={editing} onClose={() => setEditing(null)} />
      <SafetyMenu target={safety} onClose={() => setSafety(null)} onBlocked={reload} />
    </main>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Loader />
    </Suspense>
  );
}
