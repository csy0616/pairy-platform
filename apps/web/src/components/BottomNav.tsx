"use client";

// 아래 탭: 키보드 한 줄. 지금 있는 탭의 키가 눌려 있음. 어느 화면에 나오는지는 lib/nav.ts

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { SECTIONS, SECTION_IDS, hasBar, sectionOf, type SectionId } from "@/lib/nav";
import { IconAlbum, IconCamera, IconHome, IconUser, IconUsers } from "./icons";
import { cx } from "./ui";

const ICONS: Record<SectionId, typeof IconHome> = { home: IconHome, album: IconAlbum, camera: IconCamera, fam: IconUsers, card: IconUser };

// 같은 주소 안에서 꾸미기를 시작하는 화면(다이어리 · 포카)과 찍는 동안에는 잠깐 숨김
let busy = 0;
const watchers = new Set<() => void>();
const tell = (n: number) => {
  busy += n;
  watchers.forEach((f) => f());
};
const watch = (f: () => void) => {
  watchers.add(f);
  return () => watchers.delete(f);
};
export function useHideNav(on: boolean) {
  useEffect(() => {
    if (!on) return;
    tell(1);
    return () => tell(-1);
  }, [on]);
}

export function useNavShown() {
  const path = usePathname() ?? "";
  const hidden = useSyncExternalStore(watch, () => busy > 0, () => false);
  return !hidden && hasBar(path);
}

export function BottomNav() {
  const path = usePathname() ?? "";
  const shown = useNavShown();
  if (!shown) return null;
  const now = sectionOf(path);
  return (
    <>
      <div aria-hidden className="h-[calc(env(safe-area-inset-bottom)+94px+var(--dock,0px))]" />
      <nav aria-label="메뉴" className="keyboard fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[430px] gap-[5px] px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+8px)]">
        {SECTION_IDS.map((id) => {
          const Icon = ICONS[id];
          const on = now === id;
          return (
            <Link key={id} href={SECTIONS[id].href} aria-current={on ? "page" : undefined} className={cx("key key-lg flex h-[58px] flex-1 flex-col items-center justify-center gap-[3px]", on ? "key-down key-on" : "text-ink-2")}>
              <Icon size={19.5} solid={on} />
              <span className="text-[11px] leading-none font-semibold">{SECTIONS[id].label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
