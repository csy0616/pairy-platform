"use client";

// 팸 스티커북 갤러리: 하루 한 장씩 모인 것을 작은 장으로. 누르면 그날로

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { dayLabel, kstDate } from "@/lib/date";
import { useLoad } from "@/lib/hooks";
import type { BookPage } from "@/lib/types";
import { ErrorState, Loading, TopBar } from "@/components/ui";
import { FamThemeScope } from "@/components/ThemeRuntime";
import { BookPaper } from "@/components/book/BookPaper";

const EMPTY: BookPage = { items: [], steps: 0, meets: [] };

function Gallery() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useLoad(async () => {
    const [f, days] = await Promise.all([api.getFam(id), api.listBookDays(id)]);
    return { fam: f.fam, days };
  }, [id]);
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "스티커북을 불러오지 못했어요."} onRetry={() => reload()} />;
  const today = kstDate();
  const past = data.days.filter((d) => d.day !== today).sort((a, b) => b.day.localeCompare(a.day));

  return (
    <main className="px-5 pb-8">
      <FamThemeScope theme={data.fam.theme} />
      <TopBar back={`/fam/${id}`} title="우리 스티커북" className="-mx-5" />
      <h2 className="mb-3 text-[20px] font-bold">오늘</h2>
      <div className="mx-auto w-[74%]">
        <Tile fam={id} day={today} count={data.days.find((d) => d.day === today)?.item_count ?? 0} />
      </div>
      <h2 className="mt-9 mb-3 text-[20px] font-bold">지난 페이지</h2>
      {past.length ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-5">
          {past.map((d) => (
            <Tile key={d.day} fam={id} day={d.day} count={d.item_count} />
          ))}
        </div>
      ) : (
        <p className="py-8 text-center text-[14px] text-sub">하루가 지나면 여기에 한 장씩 쌓여요</p>
      )}
    </main>
  );
}

/** 작은 장. 화면에 들어올 때 그날 페이지를 읽음 */
function Tile({ fam, day, count }: { fam: string; day: string; count: number }) {
  const box = useRef<HTMLAnchorElement>(null);
  const [page, setPage] = useState<BookPage>(EMPTY);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let alive = true;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        api
          .getBookPage(fam, day)
          .then((p) => alive && setPage(p))
          .catch(() => {}); // 못 읽어도 날짜와 개수는 보임
      },
      { rootMargin: "240px" },
    );
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [fam, day]);
  return (
    <Link ref={box} href={`/fam/${fam}/book/${day}`} className="block text-[13px] transition active:scale-[0.98]">
      <span aria-hidden inert className="pointer-events-none block rounded-[12px] shadow-[0_12px_24px_-12px_rgb(30_22_30/0.45)]">
        <BookPaper day={day} page={page} />
      </span>
      <span className="mt-2 flex justify-between px-1">
        <b>{dayLabel(day)}</b>
        <span className="text-sub">{count ? `${count}개` : "비어 있음"}</span>
      </span>
    </Link>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Gallery />
    </Suspense>
  );
}
