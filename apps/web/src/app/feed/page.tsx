"use client";

// 피드: 나와 친구들이 올린 사진과 글. ?tag=겨울 이면 그 태그만

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { usePeople } from "@/lib/people";
import { Avatar, Button, Empty, ErrorState, Loading, cx, useToast } from "@/components/ui";
import { IconPlus } from "@/components/icons";
import { PostCard } from "@/components/social/PostCard";
import { SectionTabs } from "@/components/SectionTabs";

const PAGE = 20;

export default function FeedPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Feed />
    </Suspense>
  );
}

function Feed() {
  const tag = useSearchParams().get("tag") || undefined;
  return <Posts key={tag ?? ""} tag={tag} />;
}

function Posts({ tag }: { tag?: string }) {
  const toast = useToast();
  const people = usePeople();
  const { data, setData, error, loading, reload } = useLoad(async () => {
    const [posts, me, friends] = await Promise.all([api.listFeed(undefined, tag), api.getMe(), api.listFriends()]);
    return { posts, me, friends: friends.filter((f) => f.status === "accepted").sort((a, b) => Number(b.is_favorite) - Number(a.is_favorite) || b.meet_count - a.meet_count) };
  });
  const [more, setMore] = useState<"idle" | "busy" | "end">("idle");
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "피드를 불러오지 못했어요."} onRetry={() => reload()} />;
  const { posts, me, friends } = data;

  const loadMore = async () => {
    setMore("busy");
    try {
      const next = await api.listFeed(posts[posts.length - 1].created_at, tag);
      setData((d) => (d ? { ...d, posts: [...d.posts, ...next] } : d));
      setMore(next.length < PAGE ? "end" : "idle");
    } catch (e) {
      toast(errorMessage(e));
      setMore("idle");
    }
  };

  return (
    <main className="px-5">
      <SectionTabs section="fam"
        current="/feed"
        right={
          <Link href="/post/new" aria-label="글 올리기" className="-mr-2 flex size-11 items-center justify-center">
            <IconPlus size={26} />
          </Link>
        }
      />

      {tag && (
        <div className="mb-4 flex items-center justify-between">
          <h2 className="min-w-0 truncate text-[22px] font-bold tracking-[-0.03em]">#{tag}</h2>
          <Link href="/feed" className="flex min-h-11 shrink-0 items-center text-[14px] text-ink-2 underline underline-offset-4">
            전체 피드
          </Link>
        </div>
      )}
      <ul className={cx("-mx-5 mb-4 gap-3.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]", tag ? "hidden" : "flex")}>
        {[{ id: me.id, nickname: me.nickname, code: me.friend_code }, ...friends.map((f) => ({ id: f.friend_id, nickname: f.nickname, code: f.friend_code }))].map((p) => (
          <li key={p.id} className="w-[68px] shrink-0">
            <Link href={`/u/${p.code}`} className="block text-center">
              <Avatar name={p.nickname} id={p.id} size={64} />
              <span className="mt-1.5 block truncate text-[12px]">{p.id === me.id ? "내 프로필" : (people.get(p.id)?.alias ?? p.nickname)}</span>
            </Link>
          </li>
        ))}
      </ul>

      {posts.length ? (
        <div className="space-y-10">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} myId={me.id} onGone={() => reload(true)} />
          ))}
          {posts.length >= PAGE && more !== "end" && (
            <Button variant="glass" onClick={loadMore} loading={more === "busy"}>
              더 보기
            </Button>
          )}
        </div>
      ) : (
        <Empty title={tag ? "이 태그로 올라온 글이 없어요" : "아직 올라온 글이 없어요"} desc="사진이나 글을 올리면 친구들에게 보여요" action={<Button size="md" href="/post/new">글 올리기</Button>} />
      )}
    </main>
  );
}
