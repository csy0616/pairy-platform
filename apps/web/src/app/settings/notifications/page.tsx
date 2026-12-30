"use client";

// 알림 설정: 이 기기에서 받기 + 종류별 켜기/끄기. 낙상 · SOS 는 끌 수 없음

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { isNativeApp, native } from "@/lib/native";
import { disablePush, enablePush, pushState, type PushState } from "@/lib/push";
import type { NotificationSettings } from "@/lib/types";
import { ErrorState, Loading, Toggle, TopBar, useToast } from "@/components/ui";
import { SettingsButton, SettingsGroup, SettingsItem } from "@/components/SettingsList";

const DEVICE_TEXT: Record<PushState, string> = {
  on: "앱을 닫아 둬도 알림이 와요",
  off: "켜면 앱을 닫아 둬도 알림이 와요",
  denied: "폰(브라우저) 설정에서 Pairy 알림이 막혀 있어요. 설정에서 허용한 뒤 다시 켜 주세요.",
  unsupported: "이 브라우저는 알림을 받을 수 없어요",
  "needs-install": "iPhone은 공유 버튼 › 홈 화면에 추가를 한 뒤, 홈 화면의 Pairy에서 켤 수 있어요",
  "not-configured": "알림 서버가 아직 연결되지 않았어요",
};
const ROWS: { title: string; items: { key: keyof NotificationSettings; label: string; desc?: string }[] }[] = [
  {
    title: "같이 하는 것",
    items: [
      { key: "friend", label: "친구 요청 · 새 친구" },
      { key: "book", label: "스티커북에 새 사진" },
      { key: "fam", label: "팸에 들어갔을 때" },
    ],
  },
  {
    title: "내 기록",
    items: [
      { key: "goal", label: "걸음 목표 달성" },
      { key: "receipt", label: "오늘의 갓생 영수증", desc: "밤 9시" },
    ],
  },
  { title: "방해 금지", items: [{ key: "quiet", label: "밤에는 조용히", desc: "밤 11시~아침 8시 · SOS는 그대로 와요" }] },
];

export default function NotificationsPage() {
  const toast = useToast();
  const [device, setDevice] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, setData, error, loading, reload } = useLoad(() => api.getNotifications());

  useEffect(() => {
    pushState()
      .then(setDevice)
      .catch(() => setDevice("unsupported"));
  }, []);

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "불러오지 못했어요."} onRetry={() => reload()} />;

  const change = async (key: keyof NotificationSettings, v: boolean) => {
    setData({ ...data, [key]: v });
    try {
      await api.saveNotifications({ [key]: v });
    } catch (e) {
      setData(data);
      toast(errorMessage(e));
    }
  };
  const toggleDevice = async (on: boolean) => {
    setBusy(true);
    try {
      setDevice(on ? await enablePush() : await disablePush());
    } catch {
      toast("알림을 켜지 못했어요. 잠시 후 다시 시도해 주세요.");
      setDevice(await pushState());
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="px-5 pb-6">
      <TopBar back="/my" title="알림" className="-mx-5" />
      <SettingsGroup title="이 기기">
        <SettingsItem title="알림 받기" desc={device ? DEVICE_TEXT[device] : "확인하는 중…"}>
          <Toggle label="이 기기에서 알림 받기" checked={device === "on"} disabled={busy || !device || !["on", "off"].includes(device)} onChange={toggleDevice} />
        </SettingsItem>
        {device === "denied" && isNativeApp() && <SettingsButton title="폰 설정 열기" onClick={() => native("push.settings", null).catch(() => {})} />}
      </SettingsGroup>
      <SettingsGroup title="꼭 받아야 하는 알림">
        <SettingsItem title="낙상 · SOS" desc="팸 · 친구가 넘어지면 바로 와요" value="항상 켜짐" />
      </SettingsGroup>
      {ROWS.map((g) => (
        <SettingsGroup key={g.title} title={g.title}>
          {g.items.map((r) => (
            <SettingsItem key={r.key} title={r.label} desc={r.desc}>
              <Toggle label={r.label} checked={data[r.key]} onChange={(v) => change(r.key, v)} />
            </SettingsItem>
          ))}
        </SettingsGroup>
      ))}
    </main>
  );
}
