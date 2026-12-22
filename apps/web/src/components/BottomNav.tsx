"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { IconCard, IconHome, IconNfc, IconUser, IconUsers } from "./icons";
import { cx } from "./ui";

// /nfc = NFC 태그, /my = 마이 · 기기
type Tab = { href: string; label: string; icon: ReactNode; match: (p: string) => boolean };
const LEFT: Tab[] = [
  { href: "/home", label: "홈", icon: <IconHome size={22} />, match: (p) => p.startsWith("/home") || p.startsWith("/steps") },
  { href: "/friends", label: "친구", icon: <IconUsers size={22} />, match: (p) => p.startsWith("/friends") || p.startsWith("/feed") || p.startsWith("/u/") },
];
const RIGHT: Tab[] = [
  {
    href: "/fam",
    label: "팸",
    icon: <IconCard size={22} />,
    match: (p) => p.startsWith("/fam") || p.startsWith("/alerts"),
  },
  {
    href: "/my",
    label: "마이",
    icon: <IconUser size={22} />,
    match: (p) => p.startsWith("/my") || p.startsWith("/settings") || p.startsWith("/device"),
  },
];

// 집중해야 하는 화면에서는 탭바를 숨김
const HIDE = ["/fall", "/login", "/fam/new", "/fam/join", "/friends/add", "/start", "/signup", "/card/", "/receipt", "/monitor", "/booth", "/photo/", "/binder", "/post/", "/terms", "/privacy"];

export function BottomNav() {
  const path = usePathname() ?? "";
  if (/^\/fam\/[^/]+\/book\/./.test(path)) return null; // 스티커북 페이지: 도구가 아래에 있음
  if (path === "/" || HIDE.some((h) => path.startsWith(h))) return null; // "/" = 랜딩
  const nfcOn = path.startsWith("/nfc");

  const item = (t: Tab) => {
    const on = t.match(path);
    return (
      <Link key={t.href} href={t.href} className="flex flex-1 flex-col items-center gap-1 pt-2.5">
        <span
          className={cx(
            "flex size-9 items-center justify-center rounded-full transition",
            on ? "grad-primary text-white" : "text-ink-2",
          )}
        >
          {t.icon}
        </span>
        <span className={cx("text-[12px] font-semibold", on ? "text-violet" : "text-ink-2")}>{t.label}</span>
      </Link>
    );
  };

  return (
    <>
      <div className="h-28" />
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] px-4">
        <div className="glass nav-bar relative flex h-[74px] items-start rounded-[30px] px-2">
          {LEFT.map(item)}
          <Link href="/nfc" className="relative flex flex-1 flex-col items-center">
            <span className="grad-primary absolute -top-8 flex size-[62px] items-center justify-center rounded-full text-white ring-4 ring-white">
              <IconNfc size={28} />
            </span>
            <span className={cx("mt-[46px] text-[12px] font-bold", nfcOn ? "text-violet" : "text-violet/80")}>NFC</span>
          </Link>
          {RIGHT.map(item)}
        </div>
      </nav>
    </>
  );
}
