"use client";

// 랜딩의 키링 소개: 두 개가 매달려 있고, 아래 그림을 누르면 앞자리가 바뀜 (움직이는 그림은 고른 것만 받음)

import { useState } from "react";
import { KEYRINGS, KEYRING_IDS, type KeyringId } from "@/lib/keyring-store";
import { Keyring } from "./Keyring";
import { cx } from "./ui";

export function KeyringStage() {
  const [pair, setPair] = useState<[KeyringId, KeyringId]>(["heart", "orb"]);
  return (
    <div>
      <div className="flex justify-center">
        <Keyring id={pair[0]} value={3495} className="max-w-[330px] min-w-0 flex-1" />
        <Keyring id={pair[1]} value={8020} phase={1.7} className="-ml-6 max-w-[330px] min-w-0 flex-1" />
      </div>
      <div className="mx-auto mt-2 grid max-w-[560px] grid-cols-6 gap-1 sm:gap-2">
        {KEYRING_IDS.map((k) => (
          <button key={k} aria-pressed={pair.includes(k)} aria-label={KEYRINGS[k]} onClick={() => setPair(([a, b]) => (a === k || b === k ? [b, a] : [k, a]))} className="min-h-11 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/keyring/${k}-still.webp`} alt="" loading="lazy" className={cx("mx-auto h-[54px] w-full object-contain transition-opacity sm:h-[72px]", !pair.includes(k) && "opacity-55")} />
            <span className="mt-1 hidden text-[12px] sm:block">{KEYRINGS[k]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
