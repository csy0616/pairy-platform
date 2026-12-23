import Link from "next/link";
import { cx } from "@/components/ui";

const TABS = [
  { href: "/booth", label: "스티커사진" },
  { href: "/booth/id", label: "증명사진" },
  { href: "/booth/pocha", label: "포카" },
  { href: "/booth/pocha/id-card", label: "학생증" },
];

export function BoothTabs({ current, className }: { current: string; className?: string }) {
  return (
    <nav aria-label="사진 종류" className={cx("mx-auto mb-2 flex w-fit", className)}>
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} replace aria-current={t.href === current ? "page" : undefined} className={cx("relative flex h-11 items-center px-[clamp(8px,2.9vw,14px)] text-[15px] whitespace-nowrap", t.href === current ? "font-bold after:absolute after:inset-x-[clamp(8px,2.9vw,14px)] after:bottom-1 after:h-[2px] after:bg-current" : "text-sub")}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
