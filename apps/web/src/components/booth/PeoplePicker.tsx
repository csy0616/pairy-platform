"use client";

import type { Friend } from "@/lib/types";
import { Avatar, Button, Sheet, cx } from "@/components/ui";
import { IconCheck } from "@/components/icons";

export const MAX_PEOPLE = 10;

export function PeoplePicker({ open, friends, picked, onChange, onClose }: { open: boolean; friends: Friend[]; picked: string[]; onChange: (ids: string[]) => void; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="text-[20px] font-bold">같이 찍는 친구</h3>
      <p className="mt-1 text-[14px] text-sub">고른 친구의 앨범에도 사진이 들어가요</p>
      <ul className="mt-4 max-h-[46dvh] overflow-y-auto">
        {friends.length === 0 && <li className="py-8 text-center text-[14px] text-sub">아직 친구가 없어요. 혼자서도 찍을 수 있어요.</li>}
        {friends.map((f) => {
          const on = picked.includes(f.friend_id);
          return (
            <li key={f.friend_id}>
              <button
                role="checkbox"
                aria-checked={on}
                disabled={!on && picked.length >= MAX_PEOPLE}
                onClick={() => onChange(on ? picked.filter((x) => x !== f.friend_id) : [...picked, f.friend_id])}
                className="flex w-full items-center gap-3 py-2.5 text-left disabled:opacity-40"
              >
                <Avatar name={f.nickname} id={f.friend_id} size={42} />
                <span className="flex-1 text-[16px] font-bold">{f.nickname}</span>
                <span className={cx("flex size-6 items-center justify-center rounded-full", on ? "accent-fill text-white" : "ring-2 ring-ink/15 ring-inset")}>{on && <IconCheck size={14} />}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="pt-4 pb-2">
        <Button onClick={onClose}>{picked.length ? `${picked.length}명과 찍기` : "혼자 찍기"}</Button>
      </div>
    </Sheet>
  );
}
