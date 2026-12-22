import Link from "next/link";
import { cx } from "@/components/ui";

// 탭은 화면이 생기는 브랜치에서 하나씩 늘어남
const TABS = [
  { href: "/booth", label: "네컷" },
  { href: "/booth/id", label: "증명사진" },
];

export function BoothTabs({ current }: { current: string }) {
  if (TABS.length < 2) return null;
  return (
    <nav aria-label="사진 종류" className="glass mx-auto mb-3 flex w-fit rounded-full p-1">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} replace aria-current={t.href === current ? "page" : undefined} className={cx("rounded-full px-5 py-2 text-[14px] font-bold", t.href === current ? "grad-primary" : "text-sub")}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
