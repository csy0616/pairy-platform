"use client";

// 명함 카드: 04 내 명함 · 03 받은 명함에서 같이 씀

import type { ReactNode } from "react";
import { behanceUrl, instagramUrl, prettyUrl } from "@/lib/format";
import type { Card } from "@/lib/types";
import { Avatar, Glass } from "./ui";

export function CardView({ card, footer }: { card: Card; footer?: ReactNode }) {
  const links = [
    card.instagram && { label: "Instagram", value: `@${card.instagram}`, href: instagramUrl(card.instagram) },
    card.behance && { label: "Behance", value: card.behance, href: behanceUrl(card.behance) },
    card.portfolio_url && { label: "포트폴리오", value: prettyUrl(card.portfolio_url), href: card.portfolio_url },
  ].filter(Boolean) as { label: string; value: string; href: string }[];

  return (
    <Glass className="relative p-5">
      <Avatar name={card.nickname} id={card.id} size={72} />
      <h1 className="mt-4 text-[24px] font-bold">{card.nickname}</h1>
      {card.handle && <p className="mt-0.5 text-[15px] text-sub">@{card.handle}</p>}
      {card.affiliation && (
        <p className="mt-0.5 text-[14px] text-sub">{card.affiliation}</p>
      )}
      {card.bio && <p className="mt-4 text-[17px] leading-snug font-semibold break-keep">{card.bio}</p>}

      {card.tags.length > 0 && (
        <p className="mt-2 text-[14px] text-sub">{card.tags.map((t) => `#${t}`).join(" ")}</p>
      )}

      {links.length > 0 && (
        <div className="mt-5 divide-y divide-ink/8 border-t border-ink/8">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[52px] items-center gap-3 active:opacity-60"
            >
              <span className="text-[15px] font-semibold">{l.label}</span>
              <span className="min-w-0 flex-1 truncate text-right text-[14px] text-ink-2">{l.value}</span>
              <span aria-hidden className="text-[14px] text-sub">↗</span>
            </a>
          ))}
        </div>
      )}
      {footer}
    </Glass>
  );
}
