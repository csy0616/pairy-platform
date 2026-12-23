"use client";

// 팸 하나 = 폴더 하나. 멤버 우표가 폴더 위로 삐져나옴

import Link from "next/link";
import { n } from "@/lib/format";
import type { FamSummary } from "@/lib/types";
import { Avatar } from "./ui";
import { IconPlus } from "./icons";

const TURN = [-7, 4, -3, 8, -5];

export function FamCard({ fam, meId }: { fam: FamSummary; meId: string }) {
  // 나를 마지막에: 친구 얼굴이 먼저 보이게
  const people = [...fam.members.filter((m) => m.user_id !== meId), ...fam.members.filter((m) => m.user_id === meId)];
  return (
    <article className="relative drop-shadow-[0_7px_9px_rgb(40_16_28/0.2)]">
      <Link href={`/fam/${fam.id}`} className="block pt-[72px] active:opacity-80">
        <Back />
        <span className="absolute inset-x-4 top-[14px] flex">
          {people.slice(0, 5).map((p, i) => (
            <span key={p.user_id} className="max-w-[62px] min-w-0 flex-1 last:max-w-none last:flex-none" style={{ rotate: `${TURN[i]}deg`, translate: `0 ${[0, 5, -3, 4, 1][i]}px` }}>
              <Avatar name={p.nickname} id={p.user_id} size={72} />
            </span>
          ))}
        </span>
        <span className="folder-front relative block px-5 pt-5 pb-4.5">
          <span className="display block truncate pr-12 text-[25px] leading-tight font-bold tracking-[-0.04em]">{fam.name}</span>
          <span className="mt-1.5 flex items-center gap-2 text-[14px] text-ink-2">
            {fam.member_count}명
            <span aria-hidden className="leader" />
            <span>
              오늘 함께 <b className="font-serif text-[19px] font-normal">{n(fam.today_steps)}</b>걸음
            </span>
          </span>
        </span>
      </Link>
      <Link href={`/fam/${fam.id}?share=1`} aria-label={`${fam.name}에 초대하기`} className="key absolute top-[88px] right-3.5 flex size-11 items-center justify-center">
        <IconPlus size={19.5} />
      </Link>
    </article>
  );
}

/** 도트 무늬 뒷장. 탭은 오른쪽 */
export function Back() {
  return <span aria-hidden className="dots absolute inset-x-0 top-0 h-[140px] [clip-path:polygon(0_20px,1.5px_17px,5px_16px,62%_16px,66%_12px,69%_3px,72%_0,97%_0,99%_1.500px,100%_6px,100%_100%,0_100%)]" />;
}
