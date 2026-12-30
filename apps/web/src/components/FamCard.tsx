"use client";

// 그룹 하나 = 두툼한 파일 하나. 멤버 사진 카드가 꽂혀 있고, 앞 유리 너머로 비침. 누르면 앞판이 젖혀지며 열림
//   그림 원본 docs/props-3d/file.py

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { avatarArt } from "@/lib/avatar-art";
import { vibrate } from "@/lib/device";
import { n } from "@/lib/format";
import { useAvatarUrl } from "@/lib/people";
import { reducedMotion } from "@/lib/sfx";
import { stickerUrl } from "@/lib/stickers";
import type { FamSummary } from "@/lib/types";
import { IconPlus } from "./icons";

const TURN = [-7, 3, -2, 5, -4];
const LIFT = [6, 0, 9, 2, 7];

function Card({ id, i, of }: { id: string; i: number; of: number }) {
  const photo = useAvatarUrl(id);
  const art = avatarArt(id);
  return (
    <span className="file-card" style={{ "--i": i, "--x": of > 1 ? i / (of - 1) : 0.12, "--r": `${TURN[i]}deg`, "--y": `${LIFT[i]}px` } as CSSProperties}>
      <span className="file-pic" style={{ background: art.tint }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo ?? stickerUrl(art.sticker)} alt="" draggable={false} className={photo ? "size-full object-cover" : "size-[86%] object-contain"} />
      </span>
    </span>
  );
}

/** 처음 보일 때 숫자가 차오름 */
function Count({ value, run }: { value: number; run: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    if (!run || reducedMotion()) return;
    let raf = 0;
    const from = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - from - 350) / 900));
      setAt(k < 1 ? Math.round(value * (1 - (1 - k) ** 4)) : null);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [run, value]);
  return (
    <b className="num text-[24px] leading-none font-normal tabular-nums">
      <span aria-hidden>{n(at ?? value)}</span>
      <span className="sr-only">{n(value)}</span>
    </b>
  );
}

export function FamCard({ fam, meId }: { fam: FamSummary; meId: string }) {
  const router = useRouter();
  const box = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  const [open, setOpen] = useState(false);
  // 나를 마지막에: 친구 얼굴이 먼저 보이게
  const people = [...fam.members.filter((m) => m.user_id !== meId), ...fam.members.filter((m) => m.user_id === meId)].slice(0, 5);
  const href = `/fam/${fam.id}`;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const eye = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.35 });
    eye.observe(el);
    return () => {
      eye.disconnect();
      setOpen(false); // 다녀오면 다시 닫혀 있게
    };
  }, []);

  const enter = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || reducedMotion()) return;
    e.preventDefault();
    if (open) return;
    setOpen(true);
    vibrate(12);
    setTimeout(() => router.push(href), 430);
  };
  // 마우스를 따라 살짝 기울고, 유리의 빛도 따라감
  const tilt = (e: PointerEvent) => {
    const el = box.current;
    if (!el || e.pointerType !== "mouse" || reducedMotion()) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const flat = () => {
    box.current?.style.removeProperty("--px");
    box.current?.style.removeProperty("--py");
  };

  return (
    <article ref={box} data-perch="" data-in={seen || undefined} data-open={open || undefined} onPointerMove={tilt} onPointerLeave={flat} className="file">
      <div className="file-tilt">
        <Link href={href} onClick={enter} className="file-link">
          <span aria-hidden className="file-back" />
          <span aria-hidden className="file-cards">
            {people.map((p, i) => (
              <Card key={p.user_id} id={p.user_id} i={i} of={people.length} />
            ))}
          </span>
          <span className="file-front">
            <span aria-hidden className="file-shine" />
            <span className="relative flex h-full flex-col justify-between px-[7%] pt-[5%] pb-[8.5%]">
              <span className="display block truncate pr-14 text-[25px] leading-tight font-bold tracking-[-0.04em]">{fam.name}</span>
              <span className="flex items-end justify-between text-[14px] leading-none">
                <span>{fam.member_count}명</span>
                <span className="flex items-end gap-1">
                  <span className="mr-0.5">오늘 함께</span>
                  <Count value={fam.today_steps} run={seen} />
                  걸음
                </span>
              </span>
            </span>
          </span>
        </Link>
        <Link href={`${href}?share=1`} aria-label={`${fam.name}에 초대하기`} className="file-add key flex size-11 items-center justify-center">
          <IconPlus size={19.5} />
        </Link>
      </div>
    </article>
  );
}
