"use client";

// 01_home_1 홈: 오늘 걸음 -> 만들기 -> 오늘 다이어리 한 장 -> 우리 그룹 -> 나머지

import Link from "next/link";
import { api } from "@/lib/api";
import { useAlertRefresh, useLoad } from "@/lib/hooks";
import { timeAgo } from "@/lib/date";
import { Avatar, ErrorState, Glass, Loading } from "@/components/ui";
import { IconBell, IconChevron, IconMeet } from "@/components/icons";
import { useLiveSteps } from "@/components/Steps";
import { Stepper } from "@/components/Stepper";
import { SettingsGroup, SettingsLink } from "@/components/SettingsList";
import { AlertBadge } from "@/components/AlertListener";
import { OccasionCard } from "@/components/OccasionCard";
import { MeetPrompt } from "@/components/MeetPrompt";
import { PushNudge } from "@/components/PushNudge";
import { MakeShelf } from "@/components/MakeShelf";
import { FairyCard } from "@/components/fairy/FairyCard";
import { FamCard } from "@/components/FamCard";
import { TodayPage } from "@/components/diary/TodayPage";
import type { HomeData } from "@/lib/types";

export default function HomePage() {
  const { data, error, loading, reload } = useLoad(() => api.getHome());
  useAlertRefresh(() => reload(true), 15000);

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "불러오지 못했어요."} onRetry={() => reload()} />;
  return <Home data={data} />;
}

function Home({ data }: { data: HomeData }) {
  const { me, incomingAlerts } = data;
  const fam = data.fams[0];
  const s = data.safety;
  const who = [s.notify_fams && "그룹", s.notify_friends && "친구"].filter(Boolean).join(", ");

  return (
    <main className="relative px-5 pb-4">
      {/* 머리띠: 검은 도트 리본에 필기체 */}
      <header className="dots -mx-5 flex h-[74px] items-center justify-between pr-2.5 pl-5 pt-[env(safe-area-inset-top)] [box-sizing:content-box]">
        <span className="logo-text -rotate-2 bg-[url(/textures/paper.webp),linear-gradient(#fffdfc,#fffdfc)] px-4 pt-1 pb-0.5 text-[36px] leading-[1.2] text-[#211d1f] shadow-[0_2px_3px_rgb(0_0_0/0.5)]">Pairy</span>
        <span className="flex gap-1.5">
        <Link href="/nfc" className="key flex h-11 items-center gap-1.5 px-3 text-[13px] font-semibold">
          <IconMeet size={19.5} /> 맞대기
        </Link>
        <Link href="/alerts" aria-label={incomingAlerts.length ? `긴급 알림 ${incomingAlerts.length}개` : "알림"} className="key relative flex size-11 items-center justify-center">
          <IconBell size={19.5} />
          {incomingAlerts.length > 0 && <span className="absolute -top-1 -right-1 size-3 bg-danger ring-2 ring-white" />}
        </Link>
        </span>
      </header>

      {/* 그룹 멤버 긴급 알림 */}
      {incomingAlerts.map((a) => (
        <Link key={a.id} href={`/alerts/${a.id}`} className="mt-4 flex items-center gap-3 border-2 border-danger bg-[#fff3f4] p-3.5 text-[#1f1a22]">
          <Avatar name={a.nickname} id={a.user_id} size={44} badge={<AlertBadge />} />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-bold break-keep">{a.nickname}님에게 낙상이 감지됐어요</span>
            <span className="text-[13px] text-[#8b2f3f]">{timeAgo(a.sent_at)}, 눌러서 확인하기</span>
          </span>
          <IconChevron />
        </Link>
      ))}

      <Today data={data} />
      <OccasionCard name={me.nickname} urgent={incomingAlerts.length > 0 || !!data.myActiveAlert} />
      <FairyCard />
      <div className="mt-6">
        <MeetPrompt />
        <PushNudge />
      </div>

      <MakeShelf />

      <section aria-label="오늘 다이어리" className="mt-11">
        <TodayPage name={me.nickname} />
      </section>

      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-[26px] font-bold tracking-[-0.04em]">우리 그룹</h2>
          <Link href="/fam" className="flex min-h-11 items-center text-[14px] text-ink-2 underline underline-offset-4">
            모두 보기
          </Link>
        </div>
        {fam ? (
          <FamCard fam={fam} meId={me.id} />
        ) : (
          <Glass className="p-5">
            <p className="text-[16px] font-bold">아직 그룹이 없어요</p>
            <p className="mt-1 text-[14px] text-sub">친구를 골라 우리 그룹을 만들어 보세요</p>
            <Link href="/fam/new" className="grad-primary mt-4 inline-flex h-11 items-center px-6 text-[14px] font-semibold">
              그룹 만들기
            </Link>
          </Glass>
        )}
      </section>

      <nav aria-label="더 보기" className="mt-7">
        <SettingsGroup>
          <SettingsLink href="/receipt" title="오늘의 영수증" />
          <SettingsLink href="/friends" title="친구" />
          <SettingsLink href="/binder/diary" title="다이어리" />
          <SettingsLink
            href="/settings/safety"
            title="낙상 감지"
            value={<span className={!s.fall_detection_enabled || !who || !data.recipientCount ? "font-semibold text-danger" : ""}>{!s.fall_detection_enabled ? "꺼짐" : who && data.recipientCount ? `${who} ${data.recipientCount}명에게` : "받을 사람 없음"}</span>}
          />
        </SettingsGroup>
      </nav>
    </main>
  );
}

function Today({ data }: { data: HomeData }) {
  const { steps, pulse } = useLiveSteps({ steps: data.stepsToday });
  const alert = data.myActiveAlert;
  return (
    <section className="relative">
      <Stepper steps={steps} goal={data.stepGoal} pulse={pulse} href="/steps" className="-mt-7" />
      {alert ? (
        <Link href={alert.status === "countdown" ? `/fall?id=${alert.id}` : `/fall/${alert.id}/sent`} className="mt-4 flex min-h-12 items-center justify-between grad-danger px-5 text-[15px] font-semibold">
          {alert.status === "countdown" ? "넘어짐이 감지됐어요, 확인하기" : "도움 요청 중, 상태 보기"}
          <IconChevron />
        </Link>
      ) : (
        data.device === "disconnected" && (
          <Link href="/device" className="mt-3 inline-flex min-h-11 items-center gap-1 text-[14px] font-semibold text-[#a85a08]">
            키링 연결이 끊겼어요 <IconChevron size={16} />
          </Link>
        )
      )}
    </section>
  );
}
