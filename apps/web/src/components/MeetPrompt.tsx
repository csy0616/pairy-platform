"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Friend, RecentMeet } from "@/lib/types";
import { Avatar } from "./ui";
import { IconCamera, IconClose } from "./icons";

const KEY = "pairy-meet-dismissed";

/** 방금(30분 안) 키링이나 NFC로 맞댄 친구가 있으면 "같이 찍을래요?" */
export function MeetPrompt() {
  const [meet, setMeet] = useState<(RecentMeet & Pick<Friend, "friend_code">) | null>(null);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      const m = (await api.recentMeets())[0];
      let seen = "";
      try {
        seen = sessionStorage.getItem(KEY) ?? "";
      } catch {
        /* 무시 */
      }
      if (!m || seen === `${m.friend_id}:${m.meet_count}`) return alive && setMeet(null);
      const f = (await api.listFriends()).find((x) => x.friend_id === m.friend_id);
      if (alive) setMeet(f ? { ...m, friend_code: f.friend_code } : null);
    };
    const run = () => document.visibilityState === "visible" && check().catch(() => {});
    run();
    const t = setInterval(run, 20_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  if (!meet) return null;
  const dismiss = () => {
    try {
      sessionStorage.setItem(KEY, `${meet.friend_id}:${meet.meet_count}`);
    } catch {
      /* 무시 */
    }
    setMeet(null);
  };
  return (
    <div className="glass animate-slide-up mb-3 flex items-center gap-3 rounded-[22px] p-3.5">
      <Avatar name={meet.nickname} id={meet.friend_id} size={44} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold">{meet.nickname}님과 만났네요</p>
        <p className="text-[12.5px] text-sub">{meet.meet_count}번째 맞대기 · 같이 찍을래요?</p>
      </div>
      <Link href={`/booth?with=${meet.friend_code}`} className="grad-primary flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold">
        <IconCamera size={18} /> 찍기
      </Link>
      <button aria-label="닫기" onClick={dismiss} className="flex size-8 shrink-0 items-center justify-center text-sub">
        <IconClose size={18} />
      </button>
    </div>
  );
}
