"use client";

// 계정 · 개인정보

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { copyText } from "@/lib/device";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { downloadMyData } from "@/lib/my-data";
import { getSupabase, IS_DEMO } from "@/lib/supabase/client";
import { ErrorState, Loading, Sheet, TopBar, useToast } from "@/components/ui";
import { PasswordForm } from "@/components/PasswordForm";
import { SettingsButton, SettingsGroup, SettingsItem } from "@/components/SettingsList";

export default function AccountPage() {
  const router = useRouter();
  const toast = useToast();
  const [pwOpen, setPwOpen] = useState(false);
  const [busy, setBusy] = useState<null | "data" | "logout">(null);
  const { data, error, loading, reload } = useLoad(async () => {
    const me = await api.getMe();
    const email = IS_DEMO ? "demo@pairy.app" : ((await getSupabase().auth.getUser()).data.user?.email ?? "");
    return { me, email };
  });

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "불러오지 못했어요."} onRetry={() => reload()} />;

  const exportData = async () => {
    setBusy("data");
    try {
      await downloadMyData();
      toast("내 데이터를 저장했어요");
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const logout = async () => {
    setBusy("logout");
    await getSupabase().auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  return (
    <main className="px-5 pb-6">
      <TopBar back="/my" title="계정 · 개인정보" className="-mx-5" />

      <SettingsGroup title="계정">
        <SettingsItem title="이메일" value={data.email} />
        <SettingsButton
          title="친구 번호"
          value={<b className="tracking-[0.1em]">{data.me.friend_code}</b>}
          onClick={async () => toast((await copyText(data.me.friend_code)) ? "친구 번호를 복사했어요" : "복사하지 못했어요")}
        />
        <SettingsButton title="비밀번호 바꾸기" onClick={() => (IS_DEMO ? toast("데모에서는 바꿀 수 없어요") : setPwOpen(true))} />
      </SettingsGroup>

      <SettingsGroup title="개인정보">
        <SettingsItem title="위치" desc="넘어졌을 때, 알림이 진행되는 동안에만 저장해요" />
        <SettingsButton title="내 데이터 받기" desc="프로필 · 걸음 · 친구 · 알림 기록을 파일로" onClick={exportData} disabled={busy !== null} />
      </SettingsGroup>

      {!IS_DEMO && (
        <SettingsGroup>
          <SettingsButton title={busy === "logout" ? "로그아웃 중…" : "로그아웃"} onClick={logout} disabled={busy !== null} />
        </SettingsGroup>
      )}

      <Sheet open={pwOpen} onClose={() => setPwOpen(false)}>
        <h3 className="mb-5 text-[20px] font-bold">비밀번호 바꾸기</h3>
        <div className="pb-2">
          <PasswordForm onDone={() => setPwOpen(false)} />
        </div>
      </Sheet>
    </main>
  );
}
