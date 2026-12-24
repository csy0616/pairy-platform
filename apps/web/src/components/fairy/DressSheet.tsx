"use client";

// 페어리 이름 · 방 · 머리 장식. 별사탕을 먹을수록 열림

import { useState } from "react";
import { ROOMS, WEARS, stageOf, type RoomId, type WearId } from "@/lib/fairy";
import { KEYRINGS, KEYRING_IDS, setKeyring, useKeyring } from "@/lib/keyring-store";
import type { Fairy } from "@/lib/types";
import { Button, Sheet, cx } from "@/components/ui";

type Props = { open: boolean; fairy: Fairy; onClose: () => void; onSave: (v: Partial<Pick<Fairy, "name" | "room" | "wear">>) => void };
export function DressSheet(p: Props) {
  return (
    <Sheet open={p.open} onClose={p.onClose}>
      <Body {...p} />
    </Sheet>
  );
}
const WEAR_X: Record<WearId, number> = { ribbon: 0, crown: 1, beret: 2, glasses: 3 };

function Body({ fairy, onClose, onSave }: Props) {
  const { keyring } = useKeyring();
  const [name, setName] = useState(fairy.name);
  return (
    <div className="pb-2">
      <h2 className="text-[22px] font-bold">꾸미기</h2>
      <label className="mt-3 block text-[14px] font-semibold">
        이름
        <input value={name} maxLength={8} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && name.trim() !== fairy.name && onSave({ name: name.trim() })} className="field h-12 w-full px-1 text-[17px] outline-none" />
      </label>
      <h3 className="mt-5 text-[14px] font-semibold">페어리</h3>
      <p className="mb-2 text-[13px] text-sub">키링마다 다른 페어리가 살아요. 고르면 키링도 같이 바뀌어요</p>
      <div role="radiogroup" aria-label="페어리" className="grid grid-cols-3 gap-2.5">
        {KEYRING_IDS.map((id) => (
          <button key={id} role="radio" aria-checked={keyring === id} onClick={() => setKeyring(id)} className="text-[13px]">
            <span className={cx("tile relative flex h-[96px] items-end justify-center overflow-hidden bg-[#fff]", keyring === id && "is-on")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/keyring/${id}-still.webp`} alt="" className="absolute top-1.5 left-1.5 h-[38px] w-[34px] object-contain" />
              <span className="mb-1 block size-[112px] shrink-0 [image-rendering:pixelated]" style={{ background: `url(/fairy/${id}.png) 0 -${Math.max(1, stageOf(fairy.fed)) * 112}px / 672px 560px` }} />
            </span>
            <span className={cx("mt-1.5 block", keyring === id ? "font-bold" : "text-sub")}>{KEYRINGS[id]}</span>
          </button>
        ))}
      </div>
      <h3 className="mt-5 mb-2 text-[14px] font-semibold">방</h3>
      <div role="radiogroup" aria-label="방" className="grid grid-cols-2 gap-2.5">
        {(Object.keys(ROOMS) as RoomId[]).map((id) => {
          const shut = fairy.fed < ROOMS[id].from;
          return (
            <button key={id} role="radio" aria-checked={fairy.room === id} disabled={shut} onClick={() => onSave({ room: id })} className="text-[13px]">
              <span className={cx("tile block aspect-[4/3] bg-cover [image-rendering:pixelated]", fairy.room === id && "is-on", shut && "opacity-35 grayscale")} style={{ backgroundImage: `url(/fairy/${id}.png)` }} />
              <span className={cx("mt-1.5 block", fairy.room === id ? "font-bold" : "text-sub")}>{shut ? `별사탕 ${ROOMS[id].from}개부터` : ROOMS[id].label}</span>
            </button>
          );
        })}
      </div>
      <h3 className="mt-5 mb-2 text-[14px] font-semibold">머리 장식</h3>
      <div role="radiogroup" aria-label="머리 장식" className="grid grid-cols-5 gap-2">
        <button role="radio" aria-checked={!fairy.wear} onClick={() => onSave({ wear: "" })} className="text-[12px]">
          <span className={cx("tile flex h-14 items-center justify-center bg-[#fff] text-[13px] text-[#6b6170]", !fairy.wear && "is-on")}>없음</span>
          <span className="mt-1.5 block text-sub">그대로</span>
        </button>
        {(Object.keys(WEARS) as WearId[]).map((id) => {
          const shut = fairy.fed < WEARS[id].from;
          return (
            <button key={id} role="radio" aria-checked={fairy.wear === id} disabled={shut} onClick={() => onSave({ wear: id })} className="text-[12px]">
              <span className={cx("tile flex h-14 items-center justify-center overflow-hidden bg-[#fff]", fairy.wear === id && "is-on")}>
                <span className={cx("block h-9 w-[60px] shrink-0 [image-rendering:pixelated]", shut && "opacity-30 grayscale")} style={{ background: `url(/fairy/wear.png) ${-WEAR_X[id] * 60}px 0 / 240px 36px` }} />
              </span>
              <span className={cx("mt-1.5 block", fairy.wear === id ? "font-bold" : "text-sub")}>{shut ? `${WEARS[id].from}개부터` : WEARS[id].label}</span>
            </button>
          );
        })}
      </div>
      <Button className="mt-4" onClick={onClose}>
        완료
      </Button>
    </div>
  );
}
