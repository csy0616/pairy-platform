"use client";

// 마이 = 설정 첫 화면 (목록형 시안). 여기에는 메뉴와 지금 상태만 두고, 바꾸는 건 각 화면에서
//   걸음 기록 · 영수증은 홈, 시리얼 모니터는 내 키링 화면에 있음

import Link from "next/link";
import { api } from "@/lib/api";
import { useLoad, useNow } from "@/lib/hooks";
import { THEMES } from "@/lib/theme";
import { useThemePrefs } from "@/lib/theme-store";
import { deviceStatus } from "@/lib/types";
import { Avatar, ErrorState, Loading } from "@/components/ui";
import { IconBell, IconChevron, IconClock, IconKey, IconPalette, IconShield, IconUser, IconUsers } from "@/components/icons";
import { SettingsGroup, SettingsLink } from "@/components/SettingsList";

export default function MyPage() {
  const now = useNow(10000);
  const { theme } = useThemePrefs();
  const { data, error, loading, reload } = useLoad(async () => {
    const [me, devices, safety, recipients] = await Promise.all([
      api.getMe(),
      api.listDevices(),
      api.getSafety(),
      api.getRecipientCount(),
    ]);
    return { me, devices, safety, recipients };
  });

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "불러오지 못했어요."} onRetry={() => reload()} />;

  const { me, devices, safety, recipients } = data;
  const connected = now > 0 && deviceStatus(devices[0], now) === "connected";

  return (
    <main className="px-5 pb-6">
      <header className="px-2 pt-[calc(env(safe-area-inset-top)+28px)] pb-4">
        <h1 className="text-[28px] font-bold">설정</h1>
      </header>

      <Link href="/card" className="glass flex items-center gap-3.5 rounded-[20px] p-4 active:opacity-70">
        <Avatar name={me.nickname} id={me.id} size={52} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px] font-bold">{me.nickname}</span>
          <span className="block truncate text-[13px] text-sub">{me.handle ? `@${me.handle} · ` : ""}내 명함 보기</span>
        </span>
        <IconChevron size={18} className="text-mute" />
      </Link>

      <SettingsGroup title="키링 · 안전">
        <SettingsLink
          href="/device"
          icon={<IconKey size={18} />}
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
          icon={<IconShield size={18} />}
          title="낙상 감지"
          value={safety.fall_detection_enabled ? `켜짐 · ${safety.wait_seconds}초` : "꺼짐"}
        />
        <SettingsLink href="/settings/safety#recipients" icon={<IconUsers size={18} />} title="알림 받을 사람" value={`${recipients}명`} />
      </SettingsGroup>

      <SettingsGroup title="꾸미기">
        <SettingsLink href="/settings/theme" icon={<IconPalette size={18} />} title="테마" value={THEMES[theme].label} />
      </SettingsGroup>

      <SettingsGroup title="일반">
        <SettingsLink href="/settings/notifications" icon={<IconBell size={18} />} title="알림" />
        <SettingsLink href="/alerts" icon={<IconClock size={18} />} title="긴급 알림 기록" />
        <SettingsLink href="/settings/account" icon={<IconUser size={18} />} title="계정 · 개인정보" />
      </SettingsGroup>
    </main>
  );
}
