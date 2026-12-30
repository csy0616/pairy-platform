"use client";

import { useActiveTheme } from "@/lib/theme-store";
import { stickerUrl } from "@/lib/stickers";
import type { ThemeId } from "@/lib/theme";

// 테마 장식 스티커. 깔끔은 로고 옆 별 하나만, 드림은 장식 없음
const DECO: Partial<Record<ThemeId, (string | null)[]>> = {
  clean: [null, null, "holostar"],
  fairy: ["fairybutterfly", "wingnote", "jellycrown"],
  gyaru: ["jellyribbon", "jellyflower", "jellycrown"],
  mono: ["chromestar", "chromeheart", "wingheart"],
};

/** slot 0~2: 자리마다 다른 스티커. 부모는 position: relative */
export function ThemeDeco({ slot, size = 56, className }: { slot: 0 | 1 | 2; size?: number; className?: string }) {
  const id = DECO[useActiveTheme()]?.[slot];
  if (!id) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={stickerUrl(id)} alt="" aria-hidden width={size} height={size} className={`pointer-events-none absolute object-contain ${className ?? ""}`} />;
}

// 홈 바로가기 아이콘: 스티커 테마에서는 아이콘 자리에 스티커
const TILES: Partial<Record<ThemeId, Record<"nfc" | "booth" | "card", string>>> = {
  fairy: { nfc: "keywand", booth: "fairybutterfly", card: "holofolder" },
  gyaru: { nfc: "flipphone", booth: "quiltheart", card: "holofolder" },
  mono: { nfc: "flipphone", booth: "headphones", card: "lockheart" },
};
export function ThemeIcon({ slot, children }: { slot: "nfc" | "booth" | "card"; children: React.ReactNode }) {
  const id = TILES[useActiveTheme()]?.[slot];
  if (!id) return children;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={stickerUrl(id)} alt="" aria-hidden className="-mt-1 -mb-1 h-[46px] w-[52px] object-contain object-left" />;
}
