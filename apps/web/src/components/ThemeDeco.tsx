"use client";

import { useActiveTheme } from "@/lib/theme-store";
import { stickerUrl } from "@/lib/stickers";
import type { ThemeId } from "@/lib/theme";

// 테마 장식 스티커. 깔끔 · 드림은 장식 없음
const DECO: Partial<Record<ThemeId, (string | null)[]>> = {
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
