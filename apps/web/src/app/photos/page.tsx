"use client";

// 내 앨범: 내가 찍은 것 + 친구가 나와 찍은 것

import Link from "next/link";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/hooks";
import { Button, Empty, ErrorState, Loading } from "@/components/ui";
import { SectionTabs } from "@/components/SectionTabs";

export default function PhotosPage() {
  const { data, error, loading, reload } = useLoad(() => api.listPhotos());
  return (
    <main className="px-5 pb-6">
      <SectionTabs section="album" current="/photos" />
      {loading && !data ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState message={error ?? "앨범을 불러오지 못했어요."} onRetry={() => reload()} />
      ) : data.length === 0 ? (
        <Empty title="첫 사진을 찍어 볼까요" desc="친구와 스티커사진을 찍으면 서로의 앨범에 모여요" action={<Button size="md" href="/booth">같이 찍기</Button>} />
      ) : (
        <div className="columns-2 gap-3 pt-4">
          {data.map((p) => (
            <Link key={p.id} href={`/photo/${p.id}`} className="mb-3 block break-inside-avoid active:opacity-80">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`${p.people.map((x) => x.nickname).join(", ")} 사진`} loading="lazy" className="w-full rounded-[3px]" style={{ aspectRatio: p.width / p.height }} />
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
