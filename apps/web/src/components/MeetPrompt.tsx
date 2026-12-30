"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Friend, Profile, RecentMeet } from "@/lib/types";
import { MeetFx } from "./fx/Fairy";
import { Avatar } from "./ui";
import { IconCamera, IconClose } from "./icons";

const KEY = "pairy-meet-dismissed";
const FELT = "pairy-meet-felt"; // 이 만남의 '우웅' 장면을 이미 봤는지

/** 방금(30분 안) 키링이나 NFC로 맞댄 친구가 있으면 "같이 찍을래요?" */
export function MeetPrompt() {
  const [meet, setMeet] = useState<(RecentMeet & Pick<Friend, "friend_code">) | null>(null);

  const [fx, setFx] = useState<Profile | null>(null);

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
      if (!alive) return;
      setMeet(f ? { ...m, friend_code: f.friend_code } : null);
      if (!f) return;
      const key = `${m.friend_id}:${m.meet_count}`;
      try {
        if (localStorage.getItem(FELT) === key) return;
        localStorage.setItem(FELT, key);
      } catch {
        return; // 저장이 안 되면 매번 뜨니까 건너뜀
      }
      const me = await api.getMe();
      if (alive) setFx(me);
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
    <>
      {fx && (
        <MeetFx
          me={{ id: fx.id, name: fx.nickname }}
          friend={{ id: meet.friend_id, name: meet.nickname }}
          text={`${meet.meet_count}번째 만남`}
          onDone={() => setFx(null)}
        />
      )}
      <div className="glass animate-slide-up mb-3 flex items-center gap-3 py-3 pr-1 pl-3">
        <Avatar name={meet.nickname} id={meet.friend_id} size={44} />
        <div className="min-w-0 flex-1">
          <p className="display truncate text-[18px] font-bold tracking-[-0.03em]">{meet.nickname}, {meet.meet_count}번째 만남</p>
          <p className="text-[13px] text-sub">만난 김에 같이 찍을래요?</p>
        </div>
        <Link href={`/booth?with=${meet.friend_code}`} className="grad-primary flex h-11 shrink-0 items-center gap-2 px-4 text-[14px] font-semibold">
          <IconCamera size={18} /> 찍기
        </Link>
        <button aria-label="닫기" onClick={dismiss} className="-mr-2 -ml-1 flex size-11 shrink-0 items-center justify-center text-sub">
          <IconClose size={18} />
        </button>
      </div>
    </>
  );
}
