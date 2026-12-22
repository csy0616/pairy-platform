import Link from "next/link";
import { cx } from "@/components/ui";

const TABS = [
  { href: "/feed", label: "피드" },
  { href: "/friends", label: "친구 목록" },
];

/** 친구 탭 안의 피드 / 목록 */
export function SocialTabs({ current }: { current: "/feed" | "/friends" }) {
  return (
    <nav aria-label="친구" className="glass mb-4 flex rounded-full p-1">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={current === t.href ? "page" : undefined} className={cx("flex h-10 flex-1 items-center justify-center rounded-full text-[15px] font-bold", current === t.href ? "grad-primary" : "text-sub")}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
