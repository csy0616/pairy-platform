"use client";

// 01_home_1 홈: 오늘 걸음 -> 오늘 다이어리 한 장 -> 만들기 -> 우리 팸 -> 나머지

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
import { MeetPrompt } from "@/components/MeetPrompt";
import { PushNudge } from "@/components/PushNudge";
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
  const who = [s.notify_fams && "팸", s.notify_friends && "친구"].filter(Boolean).join(", ");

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

      {/* 팸 멤버 긴급 알림 */}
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
      <div className="mt-6">
        <MeetPrompt />
        <PushNudge />
      </div>

      <section aria-label="오늘 다이어리" className="mt-11">
        <TodayPage />
      </section>

      {/* 만들기: 도트 천 위에 물건을 늘어놓음. 물건을 누르면 바로 그 화면 */}
      <section aria-labelledby="make" className="dots-soft relative -mx-5 mt-11 h-[430px] overflow-hidden">
        <h2 id="make" className="display absolute top-5 left-5 z-10 bg-white px-2.5 py-1 text-[21px] font-bold tracking-[-0.03em] text-[#1f1a22] shadow-[0_1px_2px_rgb(40_16_28/0.3)] -rotate-2">
          오늘은 뭐 만들지
        </h2>
        {MAKE.map((m) => (
          <Link key={m.href} href={m.href} className="group absolute flex flex-col items-center" style={{ left: m.x, top: m.y, zIndex: m.z }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.img} alt="" className="max-w-none drop-shadow-[0_8px_8px_rgb(40_16_28/0.3)] transition-transform group-active:scale-95" style={{ width: m.w, rotate: m.turn }} />
            <span className="relative z-10 bg-[#fffdfc] px-2 py-1 text-[13px] leading-none font-semibold text-[#1f1a22] shadow-[0_1px_2px_rgb(40_16_28/0.35)]" style={{ marginTop: m.gap, rotate: m.tag, translate: m.shift }}>
              {m.label}
            </span>
          </Link>
        ))}
      </section>

      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-[26px] font-bold tracking-[-0.04em]">우리 팸</h2>
          <Link href="/fam" className="flex min-h-11 items-center text-[14px] text-ink-2 underline underline-offset-4">
            모두 보기
          </Link>
        </div>
        {fam ? (
          <FamCard fam={fam} meId={me.id} />
        ) : (
          <Glass className="p-5">
            <p className="text-[16px] font-bold">아직 팸이 없어요</p>
            <p className="mt-1 text-[14px] text-sub">친구를 골라 우리 팸을 만들어 보세요</p>
            <Link href="/fam/new" className="grad-primary mt-4 inline-flex h-11 items-center px-6 text-[14px] font-semibold">
              팸 만들기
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
      <Link href="/steps" aria-label="걸음 수 자세히 보기" className="-mx-1 -mt-1.5 block active:opacity-85">
        <Stepper steps={steps} goal={data.stepGoal} pulse={pulse} />
      </Link>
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

/** 물건마다 자리 · 크기 · 기울기를 손으로 맞춤 (폭 390 기준, 좁은 폰에서는 오른쪽이 살짝 잘림) */
const MAKE = [
  { href: "/booth", label: "스티커사진", img: "/stickers/pinkdigicam.webp", w: 196, turn: "-9deg", x: 6, y: 74, z: 3, gap: -26, tag: "-4deg", shift: "-34px" },
  { href: "/booth/pocha/id-card", label: "학생증", img: "/cards/school-kr.webp", w: 206, turn: "8deg", x: "48%", y: 48, z: 2, gap: 6, tag: "5deg", shift: "26px" },
  { href: "/booth/pocha", label: "포카", img: "/frames/cubic_t.webp", w: 104, turn: "-7deg", x: 28, y: 246, z: 2, gap: -12, tag: "3deg", shift: "0" },
  { href: "/booth/id", label: "증명사진", img: "/icons/idphotos.webp", w: 100, turn: "5deg", x: "36%", y: 262, z: 1, gap: -8, tag: "-3deg", shift: "0" },
  { href: "/binder", label: "바인더", img: "/stickers/holofolder.webp", w: 148, turn: "-6deg", x: "61%", y: 224, z: 3, gap: -8, tag: "2deg", shift: "6px" },
];
