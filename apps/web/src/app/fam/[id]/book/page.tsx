"use client";

// 팸 스티커북 표지: 오늘 페이지로 가기 + 지난 페이지 목록

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { api } from "@/lib/api";
import { dayLabel, kstDate } from "@/lib/date";
import { useLoad } from "@/lib/hooks";
import { stickerUrl } from "@/lib/stickers";
import { ErrorState, Loading, TopBar } from "@/components/ui";
import { IconChevron } from "@/components/icons";
import { FamThemeScope } from "@/components/ThemeRuntime";

function Cover() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useLoad(async () => {
    const [f, days] = await Promise.all([api.getFam(id), api.listBookDays(id)]);
    return { fam: f.fam, days };
  }, [id]);
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "스티커북을 불러오지 못했어요."} onRetry={() => reload()} />;
  const today = kstDate();
  const now = data.days.find((d) => d.day === today);
  const past = data.days.filter((d) => d.day !== today);

  return (
    <main className="px-5 pb-6">
      <FamThemeScope theme={data.fam.theme} />
      <TopBar back={`/fam/${id}`} title="우리 스티커북" className="-mx-5" />
      <Link href={`/fam/${id}/book/${today}`} className="glass relative block overflow-hidden rounded-[24px] p-6 active:opacity-90">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={stickerUrl("butterfly-holo")} alt="" aria-hidden className="absolute -right-3 -bottom-4 w-32 rotate-12" />
        <p className="text-[14px] text-sub">{data.fam.name}</p>
        <h1 className="mt-1 text-[26px] font-bold">오늘 페이지</h1>
        <p className="mt-6 text-[14px] font-bold text-violet">{now ? `${now.item_count}개 붙어 있어요 · 같이 꾸미기` : "아직 비어 있어요 · 첫 스티커 붙이기"}</p>
      </Link>

      <h2 className="mt-7 mb-2 text-[16px] font-bold">지난 페이지</h2>
      {past.length ? (
        <div className="glass divide-y divide-ink/5 rounded-[20px] px-4">
          {past.map((d) => (
            <Link key={d.day} href={`/fam/${id}/book/${d.day}`} className="flex min-h-[54px] items-center gap-3">
              <span className="flex-1 text-[15px] font-semibold">{dayLabel(d.day)}</span>
              <span className="text-[13px] text-sub">{d.item_count}개</span>
              <IconChevron size={18} className="text-mute" />
            </Link>
          ))}
        </div>
      ) : (
        <p className="py-8 text-center text-[14px] text-sub">하루가 지나면 여기에 한 장씩 쌓여요</p>
      )}
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Cover />
    </Suspense>
  );
}
