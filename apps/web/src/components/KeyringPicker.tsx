"use client";

// 키링 모양 고르기: 내 키링 화면과 설정의 테마 화면에서 같이 씀

import { KEYRINGS, KEYRING_IDS, setKeyring, useKeyring, type KeyringId } from "@/lib/keyring-store";
import { cx } from "./ui";

export function KeyringPicker() {
  const { picked, auto } = useKeyring();
  const one = (id: KeyringId | null, label: string, art: KeyringId) => (
    <button key={label} role="radio" aria-checked={picked === id} onClick={() => setKeyring(id)} className="text-center text-[12px]">
      <span className={cx("flex h-[92px] items-center justify-center rounded-[3px] bg-white/55 ring-1 ring-ink/10", picked === id && "ring-[2.5px] ring-(--t-accent)")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/keyring/${art}-still.webp`} alt="" className={cx("h-[78px] w-full object-contain", id === null && "opacity-55")} />
      </span>
      <span className={cx("mt-1.5 block break-keep", picked === id ? "font-bold" : "text-sub")}>{label}</span>
    </button>
  );
  return (
    <div role="radiogroup" aria-label="키링 고르기" className="grid grid-cols-4 gap-x-2 gap-y-3.5">
      {one(null, "테마에 맞게", auto)}
      {KEYRING_IDS.map((k) => one(k, KEYRINGS[k], k))}
    </div>
  );
}
