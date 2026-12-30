"use client";

// 명함을 누르면 펼쳐지는 포트폴리오. 카드가 커지면서 화면을 채우고, 작품이 크게 이어짐

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { behanceUrl, instagramUrl, prettyUrl } from "@/lib/format";
import type { Card, Post } from "@/lib/types";
import { Avatar, Button } from "@/components/ui";
import { IconClose, IconPlus } from "@/components/icons";

export function Portfolio({ card, works, isMe, onClose }: { card: Card; works: Post[]; isMe: boolean; onClose: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = before;
      removeEventListener("keydown", key);
    };
  }, [onClose]);
  const links = [
    card.portfolio_url && { label: "홈페이지", value: prettyUrl(card.portfolio_url), href: card.portfolio_url },
    card.instagram && { label: "Instagram", value: `@${card.instagram}`, href: instagramUrl(card.instagram) },
    card.behance && { label: "Behance", value: card.behance, href: behanceUrl(card.behance) },
  ].filter((l) => !!l);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${card.nickname}의 포트폴리오`} className="folio">
      <div className="mx-auto max-w-[430px] px-5 pb-16">
        <div className="sticky top-0 z-10 flex justify-end pt-[calc(env(safe-area-inset-top)+10px)]">
          <button aria-label="닫기" onClick={onClose} className="glass flex size-11 items-center justify-center rounded-full">
            <IconClose />
          </button>
        </div>
        <header className="folio-rise -mt-2">
          <Avatar name={card.nickname} id={card.id} size={72} />
          <h2 className="mt-4 text-[34px] leading-tight font-extrabold break-keep">{card.nickname}</h2>
          {card.affiliation && <p className="mt-1 text-[16px] text-sub">{card.affiliation}</p>}
          {card.bio && <p className="mt-4 max-w-[30ch] text-[18px] leading-relaxed break-keep">{card.bio}</p>}
          {links.length > 0 && (
            <ul className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
              {links.map((l) => (
                <li key={l.label}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="flex min-h-[50px] items-center justify-between gap-4 text-[15px]">
                    <span className="font-bold">{l.label}</span>
                    <span className="min-w-0 truncate text-violet">{l.value}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </header>
        <div className="mt-7 space-y-8">
          {works.map((w, i) => (
            <figure key={w.id} className="folio-rise" style={{ animationDelay: `${120 + Math.min(i, 4) * 90}ms` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.photo_url} alt={w.title ?? "작품"} className="w-full rounded-[18px] bg-ink/5" style={{ aspectRatio: w.width / w.height }} />
              <figcaption className="mt-3">
                {w.title && <p className="text-[19px] font-bold">{w.title}</p>}
                {w.caption && <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-wrap text-ink-2">{w.caption}</p>}
                {w.link && (
                  <a href={w.link} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-block max-w-full truncate text-[14px] font-bold text-violet underline underline-offset-4">
                    {prettyUrl(w.link)}
                  </a>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
        {works.length === 0 && <p className="py-10 text-center text-[15px] text-sub">{isMe ? "첫 작품을 올리면 여기에 크게 보여요" : "아직 올린 작품이 없어요"}</p>}
        {isMe && (
          <Button className="mt-8" variant={works.length ? "glass" : "primary"} href="/post/new?kind=work">
            <IconPlus size={20} /> 작품 올리기
          </Button>
        )}
      </div>
    </div>,
    document.body,
  );
}
