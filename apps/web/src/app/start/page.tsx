"use client";

// 00_start 시작 화면
//  - 로그인 안 한 사람이 앱 주소를 열면 proxy 가 여기로 보냄 (?next= 로 원래 가려던 주소를 들고 옴)
//  - 시작하기 -> /signup, 로그인 -> /login  (둘 다 ?next 를 이어 줌)

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui";
import { Collage } from "@/components/Collage";
import { safeNext } from "@/lib/format";

function Start() {
  const next = safeNext(useSearchParams().get("next"), "");
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <main className="relative flex min-h-dvh flex-col overflow-clip px-5">
      <div className="mt-[max(28px,env(safe-area-inset-top))]">
        <Collage scene="start" />
      </div>

      <section className="mt-9">
        <h1 className="logo-text text-[76px] leading-none">Pairy</h1>
        <p className="display mt-4 text-[23px] leading-[1.35] font-bold tracking-[-0.04em] break-keep">키링을 맞대면 친구가 되고, 같이 찍고 꾸민 날이 모여요</p>
      </section>

      <div className="pb-safe mt-auto space-y-1 pt-8 pb-4">
        <Button href={`/signup${q}`}>시작하기</Button>
        <Button variant="ghost" className="text-ink" href={`/login${q}`}>
          로그인
        </Button>
        <p className="pt-2 text-center text-[12px] text-sub">
          <Link href="/terms" className="underline underline-offset-2">
            이용약관
          </Link>
          {", "}
          <Link href="/privacy" className="underline underline-offset-2">
            개인정보처리방침
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function StartPage() {
  return (
    <Suspense>
      <Start />
    </Suspense>
  );
}
