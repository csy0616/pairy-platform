"use client";

// 그룹 탭: 내 그룹 목록 (홈의 '모두 보기')

import Link from "next/link";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/hooks";
import { Button, ErrorState, Glass, Loading } from "@/components/ui";
import { SectionTabs } from "@/components/SectionTabs";
import { FamCard } from "@/components/FamCard";

export default function FamListPage() {
  const { data, error, loading, reload } = useLoad(async () => {
    const [fams, me] = await Promise.all([api.listMyFams(), api.getMe()]);
    return { fams, me };
  });

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "불러오지 못했어요."} onRetry={() => reload()} />;

  return (
    <main className="px-5">
      <SectionTabs
        section="fam"
        current="/fam"
        right={
          <Link href="/fam/join" className="flex min-h-11 items-center text-[14px] text-ink-2 underline underline-offset-4">
            코드로 참여
          </Link>
        }
      />

      <div className="mt-5 space-y-7">
        {data.fams.map((f) => (
          <FamCard key={f.id} fam={f} meId={data.me.id} />
        ))}
        {data.fams.length === 0 && (
          <Glass className="text-center">
            <p className="text-[16px] font-bold">아직 그룹이 없어요</p>
            <p className="mt-1 text-[14px] text-sub">친구를 골라 그룹을 만들거나, 받은 그룹 코드로 참여해 보세요</p>
          </Glass>
        )}
      </div>

      <Button href="/fam/new" className="mt-5">
        그룹 만들기
      </Button>
    </main>
  );
}
