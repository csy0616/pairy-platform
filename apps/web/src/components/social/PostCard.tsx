"use client";

// 글 하나: 사진 · 좋아요 · 댓글. 피드와 프로필에서 같이 씀

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/date";
import { vibrate } from "@/lib/device";
import { errorMessage } from "@/lib/errors";
import { prettyUrl } from "@/lib/format";
import { useLoad } from "@/lib/hooks";
import { usePeople } from "@/lib/people";
import type { Post } from "@/lib/types";
import { Avatar, Button, ConfirmSheet, Sheet, Spinner, cx, useToast } from "@/components/ui";
import { IconChat, IconHeart, IconMore } from "@/components/icons";
import { SafetyMenu, type SafetyTarget } from "@/components/SafetyMenu";

export function PostCard({ post, myId, onGone, onOpenProfile = true }: { post: Post; myId: string; onGone: () => void; onOpenProfile?: boolean }) {
  const toast = useToast();
  const alias = usePeople().get(post.owner_id)?.alias;
  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.like_count);
  const [comments, setComments] = useState(post.comment_count);
  const [talking, setTalking] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [safety, setSafety] = useState<SafetyTarget | null>(null);
  const [pop, setPop] = useState(0);
  const mine = post.owner_id === myId;
  const name = alias ?? post.nickname;

  const like = async (on: boolean) => {
    if (on === liked) return;
    setLiked(on);
    setLikes((n) => n + (on ? 1 : -1));
    if (on) vibrate(15);
    try {
      setLikes(await api.likePost(post.id, on));
    } catch (e) {
      setLiked(!on);
      setLikes((n) => n + (on ? -1 : 1));
      toast(errorMessage(e));
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await api.deletePost(post.id);
      toast("글을 지웠어요");
      onGone();
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };

  const who = (
    <>
      <Avatar name={post.nickname} id={post.owner_id} size={44} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{name}</span>
        <span className="block text-[12px] text-sub">
          {timeAgo(post.created_at)}
          {mine && (post.audience === "everyone" ? ", 모두 공개" : ", 친구 공개")}
        </span>
      </span>
    </>
  );
  return (
    <article className="flat flat-wide -mx-5 pb-1">
      <header className="flex items-center gap-2 py-2 pr-2.5 pl-5">
        {onOpenProfile ? (
          <Link href={`/u/${post.friend_code}`} className="flex min-w-0 flex-1 items-center gap-2.5">
            {who}
          </Link>
        ) : (
          <span className="flex min-w-0 flex-1 items-center gap-2.5">{who}</span>
        )}
        <button
          aria-label={mine ? "글 지우기" : "신고 또는 차단"}
          onClick={() => (mine ? setRemoving(true) : setSafety({ userId: post.owner_id, nickname: name, kind: "post", contentId: post.id }))}
          className="flex size-11 items-center justify-center text-sub"
        >
          <IconMore />
        </button>
      </header>
      <div
        className="relative mx-5 border-[9px] border-b-[34px] border-[#fffdfc] bg-ink/5 shadow-[0_1px_2px_rgb(40_16_28/0.25),0_14px_22px_-14px_rgb(40_16_28/0.45)]"
        style={{ aspectRatio: Math.min(1.6, Math.max(0.75, post.width / post.height)) }}
        onDoubleClick={() => {
          setPop((n) => n + 1);
          like(true);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={post.photo_url} alt={post.title ?? post.caption ?? `${name}님의 사진`} loading="lazy" className="size-full object-cover" />
        <span aria-hidden className="absolute right-1 -bottom-[27px] font-type text-[11px] text-[#6b6170]">
          {post.created_at.slice(2, 10).replaceAll("-", ".")}
        </span>
        {pop > 0 && (
          <span key={pop} aria-hidden className="like-pop">
            <IconHeart size={96} fill="#fff" />
          </span>
        )}
      </div>
      <div className="px-5 pt-1">
        <div className="-ml-2.5 flex items-center">
          <button aria-pressed={liked} aria-label={`좋아요 ${likes}개`} onClick={() => like(!liked)} className={cx("flex h-11 items-center gap-1.5 px-2.5 text-[14px] font-bold tabular-nums", liked && "text-[#e8447e]")}>
            <IconHeart fill={liked ? "currentColor" : "none"} />
            {likes}
          </button>
          <button aria-label={`댓글 ${comments}개`} onClick={() => setTalking(true)} className="flex h-11 items-center gap-1.5 px-2.5 text-[14px] font-bold tabular-nums">
            <IconChat />
            {comments}
          </button>
        </div>
        {post.title && <h3 className="mt-0.5 text-[17px] font-bold">{post.title}</h3>}
        {post.caption && <p className="mt-0.5 display text-[18px] leading-relaxed tracking-[-0.03em] break-words whitespace-pre-wrap">{post.caption}</p>}
        {post.link && (
          <a href={post.link} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-block max-w-full truncate text-[14px] font-bold text-violet underline underline-offset-4">
            {prettyUrl(post.link)}
          </a>
        )}
      </div>

      <Sheet open={talking} onClose={() => setTalking(false)}>
        <Comments post={post} myId={myId} onCount={setComments} onReport={(t) => (setTalking(false), setSafety(t))} />
      </Sheet>
      <SafetyMenu target={safety} onClose={() => setSafety(null)} onBlocked={onGone} />
      <ConfirmSheet open={removing} title="이 글을 지울까요?" desc="좋아요와 댓글도 같이 지워져요. 앨범의 사진은 그대로 있어요." confirmLabel="지우기" danger loading={busy} onConfirm={remove} onClose={() => setRemoving(false)} />
    </article>
  );
}

function Comments({ post, myId, onCount, onReport }: { post: Post; myId: string; onCount: (n: number) => void; onReport: (t: SafetyTarget) => void }) {
  const toast = useToast();
  const { data, error, reload } = useLoad(() => api.listPostComments(post.id));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      setText("");
      await reload(true);
      onCount((await api.listPostComments(post.id)).length);
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="pb-2">
      <h3 className="text-[18px] font-bold">댓글</h3>
      <ul className="mt-2 max-h-[42dvh] min-h-24 overflow-y-auto">
        {!data ? (
          <li className="flex justify-center py-8">{error ? <span className="text-[14px] text-sub">{error}</span> : <Spinner />}</li>
        ) : data.length ? (
          data.map((c) => (
            <li key={c.id} className="flex items-start gap-2.5 py-2">
              <Avatar name={c.nickname} id={c.user_id} size={32} />
              <div className="min-w-0 flex-1 text-[14px] leading-snug">
                <b>{c.nickname}</b> <span className="text-[12px] text-sub">{timeAgo(c.created_at)}</span>
                <p className="break-words">{c.body}</p>
              </div>
              {c.user_id === myId || post.owner_id === myId ? (
                <button disabled={busy} onClick={() => run(() => api.deletePostComment(c.id))} className="min-h-9 px-1.5 text-[12px] text-sub">
                  지우기
                </button>
              ) : (
                <button onClick={() => onReport({ userId: c.user_id, nickname: c.nickname, kind: "post_comment", contentId: c.id })} className="min-h-9 px-1.5 text-[12px] text-sub">
                  신고
                </button>
              )}
            </li>
          ))
        ) : (
          <li className="py-8 text-center text-[14px] text-sub">첫 댓글을 남겨 보세요</li>
        )}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim() && !busy) run(() => api.addPostComment(post.id, text));
        }}
      >
        <input aria-label="댓글" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="댓글 달기" className="field h-12 min-w-0 flex-1 px-1 text-[16px] outline-none " />
        <Button type="submit" size="md" className="h-12" disabled={!text.trim()} loading={busy}>
          올리기
        </Button>
      </form>
    </div>
  );
}
