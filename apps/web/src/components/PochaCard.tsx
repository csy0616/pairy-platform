"use client";

// 포카 명함 (55×85). 누르면 뒤집힘: 앞 = 사진 · 이름 · 태그, 뒤 = 소개 · 링크 · QR

import { useEffect, useState } from "react";
import type { CardTier } from "@pairy/shared";
import { avatarArt } from "@/lib/avatar-art";
import { cardUrl } from "@/lib/format";
import { stickerUrl } from "@/lib/stickers";
import { qrDataUrl } from "@/lib/share";
import type { Card, CardTheme } from "@/lib/types";
import { cx } from "./ui";

export const EDGE: Record<CardTheme | CardTier, string> = {
  basic: "linear-gradient(135deg,#FFFFFF,#E9E4EC)",
  jelly: "linear-gradient(135deg,#FFD6EA,#FF7DB8 45%,#FFC4E0 70%,#FF4FA0)",
  holo: "linear-gradient(125deg,#FFD1EA,#D9CCFF 28%,#C8F0FF 52%,#FFF4C9 74%,#FFD1EA)",
  chrome: "linear-gradient(135deg,#FFFFFF,#A9AEBC 28%,#F4F6FA 48%,#7C8294 72%,#E6E9F0)",
};
export const EDGE_LABEL: Record<CardTheme, string> = { jelly: "젤리", holo: "홀로", chrome: "크롬" };

export function PochaFront({ card, edge, className }: { card: Card; edge: CardTheme | CardTier; className?: string }) {
  const art = avatarArt(card.id);
  return (
    <div className={cx("relative overflow-hidden rounded-[7%/4.5%] p-[4.5%] text-left [container-type:inline-size]", className)} style={{ background: EDGE[edge], aspectRatio: "55/85" }}>
      <div className="relative size-full overflow-hidden rounded-[5%/3.2%]" style={{ background: `${art.tint} url(/backgrounds/${art.back}.webp) center/cover` }}>
        {card.card_photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.card_photo_url} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={stickerUrl(art.sticker)} alt="" className="absolute top-[14%] left-1/2 h-[46%] w-[72%] -translate-x-1/2 object-contain drop-shadow-[0_3px_5px_rgb(40_16_28/0.3)]" />
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1f1a22]/75 to-transparent px-[7%] pt-[24%] pb-[7%] text-[#fff]">
          <p className="truncate text-[11cqw] leading-tight font-bold">{card.nickname}</p>
          {card.handle && <p className="truncate text-[5.6cqw] opacity-85">@{card.handle}</p>}
          {card.tags.length > 0 && <p className="mt-[3%] line-clamp-2 text-[5.2cqw] leading-snug font-semibold">{card.tags.map((t) => `#${t}`).join(" ")}</p>}
        </div>
      </div>
    </div>
  );
}

function PochaBack({ card, edge }: { card: Card; edge: CardTheme | CardTier }) {
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    qrDataUrl(cardUrl(card.friend_code, "qr"), 420)
      .then((u) => alive && setQr(u))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [card.friend_code]);
  return (
    <div className="size-full overflow-hidden rounded-[7%/4.5%] p-[4.5%] [container-type:inline-size]" style={{ background: EDGE[edge] }}>
      <div className="flex size-full flex-col items-center justify-between rounded-[5%/3.2%] bg-[#fff] px-[8%] py-[10%] text-center text-[#1f1a22]">
        <div>
          <p className="text-[8cqw] font-bold">{card.nickname}</p>
          {card.affiliation && <p className="mt-[2%] text-[5cqw] text-[#6b6170]">{card.affiliation}</p>}
          {card.bio && <p className="mt-[8%] text-[6cqw] leading-snug font-semibold">{card.bio}</p>}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt={`${card.nickname} 명함 QR 코드`} className="w-[56%]" /> : <span className="aspect-square w-[56%]" />}
        <div className="w-full text-[4.8cqw] text-[#6b6170]">
          {card.instagram && <p className="truncate">Instagram @{card.instagram}</p>}
          {card.behance && <p className="truncate">Behance {card.behance}</p>}
          <p className="mt-[3%] font-bold tracking-[0.14em] text-[#1f1a22]">{card.friend_code}</p>
        </div>
      </div>
    </div>
  );
}

/** onOpen 을 주면 카드를 눌렀을 때 뒤집는 대신 그걸 함 (명함 · 포트폴리오 용도). 뒤집기는 아래 버튼으로 */
export function PochaCard({ card, edge = card.card_theme, className, onOpen }: { card: Card; edge?: CardTheme | CardTier; className?: string; onOpen?: () => void }) {
  const [back, setBack] = useState(false);
  const flip = () => setBack((v) => !v);
  if (onOpen)
    return (
      <div className={className}>
        <PochaBody card={card} edge={edge} back={back} label={`${card.nickname} 포트폴리오 열기`} onClick={onOpen} className="folio-card" />
        <button onClick={flip} className="mx-auto mt-2 block min-h-11 px-4 text-[13px] text-sub">
          카드 뒤집기
        </button>
      </div>
    );
  return <PochaBody card={card} edge={edge} back={back} label={`${card.nickname} 포카 ${back ? "뒷면" : "앞면"}, 눌러서 뒤집기`} onClick={flip} className={className} />;
}

/** 앞뒤가 있는 카드 한 장 */
export function PochaBody({ card, edge, back, label, onClick, className }: { card: Card; edge: CardTheme | CardTier; back: boolean; label: string; onClick: () => void; className?: string }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={cx("block w-full text-left [perspective:1200px]", className)}
      style={{ aspectRatio: "55/85" }}
    >
      <span className="relative block size-full transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:duration-0" style={{ transform: back ? "rotateY(180deg)" : undefined }}>
        <span className="absolute inset-0 drop-shadow-[0_14px_22px_rgb(0_0_0/0.22)] [backface-visibility:hidden]">
          <PochaFront card={card} edge={edge} />
        </span>
        <span aria-hidden={!back} className="absolute inset-0 drop-shadow-[0_14px_22px_rgb(0_0_0/0.22)] [backface-visibility:hidden]" style={{ transform: "rotateY(180deg)" }}>
          <PochaBack card={card} edge={edge} />
        </span>
      </span>
    </button>
  );
}
