"use client";

// 페어리 감지: 우웅- 울리는 파동, 두 페어리가 서로 끌려와 만나는 장면

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { vibrate } from "@/lib/device";
import { avatarArt } from "@/lib/avatar-art";
import { stickerUrl } from "@/lib/stickers";
import { reducedMotion, sfx } from "@/lib/sfx";

/** 퍼지는 파동 세 겹. 부모가 relative */
export const Waves = () => (
  <span aria-hidden className="reso absolute inset-0">
    <i />
    <i />
    <i />
  </span>
);

function Fairy({ id }: { id: string }) {
  const art = avatarArt(id);
  return (
    <div className="meetfx-fairy">
      <div>
        <svg viewBox="0 0 100 88" aria-hidden className="block w-full overflow-visible" fill="#ffe3f1" style={{ filter: "drop-shadow(0 0 10px rgb(255 170 214 / 0.9))" }}>
          <path opacity=".92" d="M49 54C34 57 13 49 12 30 11 18 21 13 30 19 40 26 47 39 49 54z" />
          <path opacity=".92" d="M51 54c15 3 36-5 37-24 1-12-9-17-18-11-10 7-17 20-19 35z" />
        </svg>
        <span
          className="absolute top-[34%] left-1/2 flex size-[58px] -translate-x-1/2 items-center justify-center rounded-full text-[22px] font-bold text-[#fff] shadow-[0_0_26px_6px_rgb(255_180_220/0.55),inset_0_3px_6px_rgb(255_255_255/0.6)]"
          style={{ background: art.tint }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={stickerUrl(art.sticker)} alt="" className="size-[72%] object-contain" />
        </span>
      </div>
    </div>
  );
}

type Who = { id: string; name: string };

export function MeetFx({ me, friend, text, onDone }: { me: Who; friend: Who; text: string; onDone: () => void }) {
  const [out, setOut] = useState(false);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const still = reducedMotion();
    if (!still) sfx.hum();
    vibrate([260, 120, 420, 420, 60]);
    const ts = [setTimeout(() => !still && sfx.chime(), 2050), setTimeout(() => setOut(true), still ? 1400 : 3700), setTimeout(() => done.current(), still ? 1750 : 4050)];
    return () => ts.forEach(clearTimeout);
  }, []);
  return createPortal(
    <button className="meetfx w-full" data-out={out || undefined} onClick={() => done.current()} aria-label={`${friend.name}의 페어리를 찾았어요. 눌러서 닫기`}>
      <span className="meetfx-stage block">
        <Waves />
        <Fairy id={me.id} />
        <Fairy id={friend.id} />
        <span className="meetfx-burst" />
      </span>
      <span className="meetfx-text mt-2 block px-8">
        <b className="block text-[24px]">{friend.name}의 페어리를 찾았어요</b>
        <span className="mt-1.5 block text-[14px] opacity-80">{text}</span>
      </span>
    </button>,
    document.body,
  );
}
