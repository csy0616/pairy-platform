"use client";

// 마이 = 설정 첫 화면 (목록형 시안). 여기에는 메뉴와 지금 상태만 두고, 바꾸는 건 각 화면에서
//   걸음 기록 · 영수증은 홈, 시리얼 모니터는 내 키링 화면에 있음

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { errorMessage } from "@/lib/errors";
import { api } from "@/lib/api";
import { useLoad, useNow } from "@/lib/hooks";
import { THEMES } from "@/lib/theme";
import { useFontPrefs } from "@/lib/font-store";
import { useThemePrefs } from "@/lib/theme-store";
import { PURPOSES, deviceStatus, type Purpose } from "@/lib/types";
import { useOccasion } from "@/lib/occasion-store";
import { OCCASIONS, isToday } from "@/lib/occasions";
import { Avatar, ErrorState, Loading, Toggle, cx, useToast } from "@/components/ui";
import { IconCheck } from "@/components/icons";
import { SectionTabs } from "@/components/SectionTabs";
import { sfx, sound } from "@/lib/sfx";
import { LetterSettings } from "@/components/LetterSettings";
import { SettingsGroup, SettingsItem, SettingsLink } from "@/components/SettingsList";

/** 페어리를 어디에 쓰는지. 명함 · 포트폴리오면 명함을 눌렀을 때 작품이 바로 열림 */
function PurposePicker({ value }: { value: Purpose }) {
  const toast = useToast();
  const [now, setNow] = useState(value);
  const pick = async (p: Purpose) => {
    if (p === now) return;
    const before = now;
    setNow(p);
    try {
      await api.setPurpose(p);
      toast(p === "portfolio" ? "이제 명함을 누르면 포트폴리오가 열려요" : "친구랑 놀기로 바꿨어요");
    } catch (e) {
      setNow(before);
      toast(errorMessage(e));
    }
  };
  return (
    <section className="flat mt-10">
      <h2 className="border-b border-ink/80 pb-2 text-[20px] font-bold tracking-[-0.03em]">페어리 용도</h2>
      <div role="radiogroup" aria-label="페어리 용도">
        {(Object.keys(PURPOSES) as Purpose[]).map((p) => (
          <button key={p} role="radio" aria-checked={now === p} onClick={() => pick(p)} className="flex min-h-[60px] w-full items-center gap-3 text-left active:opacity-60">
            <span className={cx("flex size-6 shrink-0 items-center justify-center border border-ink", now === p && "border-(--t-accent) bg-(--t-accent) text-white")}>{now === p && <IconCheck size={13} />}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-medium">{PURPOSES[p].label}</span>
              <span className="block text-[13px] leading-snug break-keep text-sub">{PURPOSES[p].desc}</span>
            </span>
          </button>
        ))}
      </div>
      {now === "portfolio" && (
        <>
          <p className="text-[13px] text-sub">내 명함을 받는 사람에게는 편지 장면 없이 바로 열려요</p>
        <Link href="/card" className="flex min-h-11 items-center text-[14px] font-semibold text-violet underline underline-offset-4">
          내 명함에서 확인하기
        </Link>
        </>
      )}
    </section>
  );
}

export default function MyPage() {
  const now = useNow(10000);
  const loud = useSyncExternalStore(sound.watch, sound.get, () => true);
  const near = useOccasion();
  const { theme } = useThemePrefs();
  const fonts = useFontPrefs();
  const { data, error, loading, reload } = useLoad(async () => {
    const [me, devices, safety, recipients] = await Promise.all([
      api.getMe(),
      api.listDevices(),
      api.getSafety(),
      api.getRecipientCount(),
    ]);
    const profile = await api.getProfile(me.friend_code).catch(() => null);
    return { me, devices, safety, recipients, purpose: profile?.purpose ?? null };
  });

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "불러오지 못했어요."} onRetry={() => reload()} />;

  const { me, devices, safety, recipients } = data;
  const connected = now > 0 && deviceStatus(devices[0], now) === "connected";

  return (
    <main className="px-5 pb-6">
      <SectionTabs section="card" current="/my" />
      {/* 회원 카드: 누르면 내 프로필 */}
      <Link href={`/u/${me.friend_code}`} className="glass relative mt-4 flex gap-4 p-4 pt-9 active:opacity-80">
        <span aria-hidden className="absolute top-3 left-1/2 h-[9px] w-14 -translate-x-1/2 rounded-full bg-ink/14 shadow-[inset_0_1.5px_2px_rgb(40_16_28/0.4)]" />
        <Avatar name={me.nickname} id={me.id} size={104} className="-rotate-2" />
        <span className="flex min-w-0 flex-1 flex-col justify-center">
          <span aria-hidden className="font-script text-[34px] leading-none">Member</span>
          <span className="display mt-2.5 truncate text-[22px] leading-tight font-bold tracking-[-0.03em]">{me.nickname}</span>
          <span className="mt-1 truncate font-type text-[13px] text-ink-2">{me.handle ? `@${me.handle}` : `no. ${me.friend_code}`}</span>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/stickers/starcharm.webp" alt="" className="absolute -right-1 -bottom-4 w-[58px] rotate-12 drop-shadow-[0_3px_3px_rgb(40_16_28/0.3)]" />
      </Link>

      {data.purpose && <PurposePicker value={data.purpose} />}

      <SettingsGroup title="키링과 안전">
        <SettingsLink
          href="/device"
          title="내 키링"
          value={
            devices.length === 0 ? (
              "연결하기"
            ) : connected ? (
              <span className="inline-flex items-center gap-1.5 text-mint-ink">
                <span className="size-1.5 rounded-full bg-green" />
                연결됨
              </span>
            ) : now ? (
              "연결 끊김"
            ) : (
              ""
            )
          }
        />
        <SettingsLink
          href="/settings/safety"
          title="낙상 감지"
          value={safety.fall_detection_enabled ? `켜짐, ${safety.wait_seconds}초` : "꺼짐"}
        />
        <SettingsLink href="/settings/safety#recipients" title="알림 받을 사람" value={`${recipients}명`} />
      </SettingsGroup>

      <SettingsGroup title="꾸미기">
        <SettingsLink href="/settings/theme" title="테마" value={THEMES[theme].label} />
        <SettingsLink href="/settings/fonts" title="글씨체" value={`${fonts.mine.length}개`} />
        <SettingsItem title="효과음" desc="셔터, 영수증 출력, 종이 넘기는 소리">
          <Toggle label="효과음" checked={loud} onChange={(v) => (sound.set(v), v && sfx.page())} />
        </SettingsItem>
        <SettingsLink href="/settings/moments" title="페어리와 기념일" value={near ? (isToday(near) ? OCCASIONS[near.id].name : `${OCCASIONS[near.id].name} ${near.left}일 전`) : "날씨, 생일"} />
        <LetterSettings purpose={data.purpose} />
      </SettingsGroup>

      <SettingsGroup title="일반">
        <SettingsLink href="/settings/notifications" title="알림" />
        <SettingsLink href="/alerts" title="긴급 알림 기록" />
        <SettingsLink href="/settings/account" title="계정과 개인정보" />
      </SettingsGroup>
    </main>
  );
}
