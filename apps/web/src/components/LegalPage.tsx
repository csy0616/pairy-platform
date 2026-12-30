import type { ReactNode } from "react";
import { TopBar } from "./ui";

export type LegalSection = { title: string; body: ReactNode };

/** 이용약관 · 개인정보처리방침 (로그인 없이 볼 수 있음) */
export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: LegalSection[] }) {
  return (
    <main className="px-5 pb-12">
      <TopBar back title={title} className="-mx-5" />
      <p className="text-[13px] text-sub">시행일 {updated}</p>
      {sections.map((s, i) => (
        <section key={s.title} className="mt-7">
          <h2 className="text-[17px] font-bold">
            {i + 1}. {s.title}
          </h2>
          <div className="mt-2 space-y-2 text-[15px] leading-relaxed text-ink-2 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">{s.body}</div>
        </section>
      ))}
    </main>
  );
}
