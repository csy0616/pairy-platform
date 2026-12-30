"use client";

// 피드: 나와 친구들이 올린 사진

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { usePeople } from "@/lib/people";
import { Avatar, Button, Empty, ErrorState, Loading, useToast } from "@/components/ui";
import { IconPlus } from "@/components/icons";
import { PostCard } from "@/components/social/PostCard";
import { SocialTabs } from "@/components/social/SocialTabs";

const PAGE = 20;

export default function FeedPage() {
  const toast = useToast();
  const people = usePeople();
  const { data, setData, error, loading, reload } = useLoad(async () => {
    const [posts, me, friends] = await Promise.all([api.listFeed(), api.getMe(), api.listFriends()]);
    return { posts, me, friends: friends.filter((f) => f.status === "accepted").sort((a, b) => Number(b.is_favorite) - Number(a.is_favorite) || b.meet_count - a.meet_count) };
  });
  const [more, setMore] = useState<"idle" | "busy" | "end">("idle");
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "피드를 불러오지 못했어요."} onRetry={() => reload()} />;
  const { posts, me, friends } = data;

  const loadMore = async () => {
    setMore("busy");
    try {
      const next = await api.listFeed(posts[posts.length - 1].created_at);
      setData((d) => (d ? { ...d, posts: [...d.posts, ...next] } : d));
      setMore(next.length < PAGE ? "end" : "idle");
    } catch (e) {
      toast(errorMessage(e));
      setMore("idle");
    }
  };

  return (
    <main className="px-5">
      <header className="flex items-center justify-between pt-[calc(env(safe-area-inset-top)+20px)] pb-4">
        <h1 className="text-[26px] font-bold">친구</h1>
        <Link href="/post/new" className="grad-primary flex h-11 items-center gap-1 rounded-full px-5 text-[15px] font-bold">
          <IconPlus size={18} /> 올리기
        </Link>
      </header>
      <SocialTabs current="/feed" />

      <ul className="-mx-5 mb-4 flex gap-3.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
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
        <div className="space-y-4">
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
        <Empty title="아직 올라온 사진이 없어요" desc="같이 찍은 스티커사진부터 올려 볼까요?" action={<Button size="md" href="/post/new">사진 올리기</Button>} />
      )}
    </main>
  );
}
