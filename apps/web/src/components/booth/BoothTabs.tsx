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
    <nav aria-label="사진 종류" className={cx("glass mx-auto mb-3 flex w-fit rounded-full p-1", className)}>
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} replace aria-current={t.href === current ? "page" : undefined} className={cx("rounded-full px-[clamp(8px,3vw,14px)] py-2 text-[14px] whitespace-nowrap font-bold", t.href === current ? "grad-primary" : "text-sub")}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
