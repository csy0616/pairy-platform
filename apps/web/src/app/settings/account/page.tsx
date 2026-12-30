"use client";

// 계정 · 개인정보

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { copyText } from "@/lib/device";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { disablePush } from "@/lib/push";
import { downloadMyData } from "@/lib/my-data";
import { getSupabase, IS_DEMO } from "@/lib/supabase/client";
import { Button, ErrorState, Loading, Sheet, TopBar, useToast } from "@/components/ui";
import { PasswordForm } from "@/components/PasswordForm";
import { SettingsButton, SettingsGroup, SettingsItem, SettingsLink } from "@/components/SettingsList";

export default function AccountPage() {
  const router = useRouter();
  const toast = useToast();
  const [pwOpen, setPwOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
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
    await disablePush(false).catch(() => {}); // 로그아웃한 기기로 남의 알림이 오지 않게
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
        <SettingsLink href="/settings/blocks" title="차단한 사람" />
      </SettingsGroup>

      <SettingsGroup title="약관">
        <SettingsLink href="/terms" title="이용약관" />
        <SettingsLink href="/privacy" title="개인정보처리방침" />
      </SettingsGroup>

      <SettingsGroup>
        {!IS_DEMO && <SettingsButton title={busy === "logout" ? "로그아웃 중…" : "로그아웃"} onClick={logout} disabled={busy !== null} />}
        <SettingsButton title="계정 삭제" danger onClick={() => setDeleteOpen(true)} disabled={busy !== null} />
      </SettingsGroup>

      <Sheet open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DeleteAccount
          onDone={() => {
            // 남은 화면 상태까지 비우려고 새로 엶
            window.location.replace("/");
          }}
        />
      </Sheet>
      <Sheet open={pwOpen} onClose={() => setPwOpen(false)}>
        <h3 className="mb-5 text-[20px] font-bold">비밀번호 바꾸기</h3>
        <div className="pb-2">
          <PasswordForm onDone={() => setPwOpen(false)} />
        </div>
      </Sheet>
    </main>
  );
}

const CONFIRM_WORD = "삭제";

function DeleteAccount({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    try {
      await api.deleteMyAccount();
      onDone();
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };
  return (
    <div className="pb-2">
      <h3 className="text-[20px] font-bold">계정을 삭제할까요?</h3>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] text-ink-2">
        <li>걸음, 친구, 사진, 스티커북에 붙인 것, 키링 등록이 모두 지워져요.</li>
        <li>같이 찍은 친구의 앨범에서도 내가 찍은 사진이 사라져요.</li>
        <li>방장인 팸은 가장 먼저 들어온 멤버에게 넘어가요.</li>
        <li>
          <b>넘어져도 더 이상 아무에게도 알림이 가지 않아요.</b>
        </li>
      </ul>
      <label htmlFor="confirm-delete" className="mt-5 block text-[14px] font-bold">
        되돌릴 수 없어요. 계속하려면 &lsquo;{CONFIRM_WORD}&rsquo;라고 적어 주세요.
      </label>
      <input id="confirm-delete" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" className="mt-2 h-12 w-full rounded-[14px] bg-ink/5 px-4 text-[16px] outline-none focus:ring-2 focus:ring-danger" />
      <Button className="mt-5" variant="danger" onClick={remove} loading={busy} disabled={word.trim() !== CONFIRM_WORD}>
        계정 삭제하기
      </Button>
    </div>
  );
}
