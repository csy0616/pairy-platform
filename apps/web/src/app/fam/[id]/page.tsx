"use client";

// 07_fam_detail_1 그룹 상세 (+ ?share=1 이면 08_fam_share_1 시트)

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api } from "@/lib/api";
import { useAlertRefresh, useLoad } from "@/lib/hooks";
import { errorMessage } from "@/lib/errors";
import { copyText } from "@/lib/device";
import { famCodeLabel, n } from "@/lib/format";
import {
  Avatar,
  Button,
  ConfirmSheet,
  ErrorState,
  Loading,
  Sheet,
  StatRow,
  TopBar,
  useToast,
} from "@/components/ui";
import { IconPlus, IconSend } from "@/components/icons";
import { SettingsButton, SettingsGroup, SettingsLink } from "@/components/SettingsList";
import { AlertBadge } from "@/components/AlertListener";
import { FamShareSheet } from "@/components/FamShareSheet";
import { FamThemeScope } from "@/components/ThemeRuntime";
import { FamSettingsSheet } from "@/components/FamSettingsSheet";
import type { FamMember } from "@/lib/types";

function shortDate(iso: string) {
  const d = new Date(iso);
  const m = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric" }).format(d).replace(/\D/g, "");
  const day = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", day: "numeric" }).format(d).replace(/\D/g, "");
  return `${m}.${day}`;
}

function FamDetail() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const { data, setData, error, loading, reload } = useLoad(async () => {
    const [d, me] = await Promise.all([api.getFam(id), api.getMe()]);
    return { ...d, me };
  }, [id]);
  useAlertRefresh(() => reload(true), 20000);
  const shareOpen = sp.get("share") === "1";
  const isNew = sp.get("new") === "1";
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [target, setTarget] = useState<FamMember | null>(null);
  const [kickOpen, setKickOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [takePhotos, setTakePhotos] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const setShare = (open: boolean) => router.replace(open ? `/fam/${id}?share=1` : `/fam/${id}`, { scroll: false });

  if (loading && !data) return <Loading />;
  if (error || !data)
    return (
      <>
        <TopBar back="/fam" title="그룹" />
        <ErrorState message={error ?? "그룹을 찾을 수 없어요."} onRetry={() => reload()} />
      </>
    );

  const { fam, members, stats, me } = data;
  const isOwner = fam.owner_id === me.id;
  const nextOwner = members.find((m) => m.user_id !== me.id);

  const leave = async () => {
    setBusy(true);
    try {
      if (takePhotos) await api.removeMyBookPhotos(fam.id);
      await api.leaveFam(fam.id);
      toast(`${fam.name}에서 나왔어요`);
      router.replace("/fam");
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };

  const kick = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await api.kickFamMember(fam.id, target.user_id);
      toast(`${target.nickname}님을 내보냈어요`);
      setKickOpen(false);
      setTarget(null);
      await reload(true);
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="px-5">
      <FamThemeScope theme={fam.theme} />
      <TopBar
        back="/fam"
        title="그룹"
        className="-mx-5"
        right={
          <button aria-label="그룹 초대 공유" onClick={() => setShare(true)} className="flex size-10 items-center justify-center text-ink">
            <IconSend size={24} />
          </button>
        }
      />

      <header className="flex items-start justify-between gap-3 pt-2">
        <div>
          <h1 className="text-[32px] leading-tight font-bold tracking-[-0.045em]">{fam.name}</h1>
          <p className="mt-1 text-[14px] text-sub">
            {members.length}명, {shortDate(fam.created_at)}부터
          </p>
        </div>
        {isOwner && (
          <Button size="sm" variant="glass" className="mt-1 shrink-0" onClick={() => setSettingsOpen(true)}>
            설정
          </Button>
        )}
      </header>
      <StatRow
        className="mt-6 mb-8"
        items={[
          ["오늘 함께", `${n(stats.today_steps)}걸음`],
          ["키링 맞대기", `${n(stats.meet_total)}번`],
        ]}
      />

      <div className="flat grid grid-cols-4 gap-y-4">
        {members.map((m) => {
          const danger = stats.alert_user_ids.includes(m.user_id);
          const mine = m.user_id === me.id;
          return (
            <button
              key={m.user_id}
              onClick={() => isOwner && !mine && setTarget(m)}
              className="flex flex-col items-center gap-1.5"
              aria-label={`${m.nickname}${danger ? " (긴급)" : ""}`}
            >
              <Avatar
                name={m.nickname}
                id={m.user_id}
                size={68}
                ring={danger ? "#e8445e" : undefined}
                badge={danger ? <AlertBadge /> : undefined}
              />
              <span className="text-center text-[14px] leading-tight">
                {mine ? "나" : m.nickname}
                {m.role === "owner" && <span className="block text-[11px] text-sub">방장</span>}
              </span>
            </button>
          );
        })}
        <button onClick={() => setShare(true)} className="flex flex-col items-center gap-1.5">
          <span className="flex size-[68px] items-center justify-center border-[1.5px] border-dashed border-ink/50 text-ink-2">
            <IconPlus size={24} />
          </span>
          <span className="text-[14px]">초대</span>
        </button>
      </div>

      <nav aria-label="그룹에서 하는 것">
        <SettingsGroup>
          <SettingsLink href={`/fam/${fam.id}/book`} title="스티커북" />
          <SettingsLink href="/booth" title="같이 찍기" />
          <SettingsButton title="그룹 코드 복사" value={<span className="font-type">{famCodeLabel(fam.invite_code)}</span>} onClick={async () => toast((await copyText(famCodeLabel(fam.invite_code))) ? "그룹 코드를 복사했어요" : famCodeLabel(fam.invite_code))} />
        </SettingsGroup>
      </nav>

      <button onClick={() => setLeaveOpen(true)} className="mt-5 w-full py-2 text-[13px] text-sub underline">
        그룹 나가기
      </button>

      <FamSettingsSheet
        open={settingsOpen}
        fam={fam}
        memberCount={members.length}
        onClose={() => setSettingsOpen(false)}
        onSaved={(f) => setData((d) => (d ? { ...d, fam: f } : d))}
      />

      <FamShareSheet
        open={shareOpen}
        onClose={() => setShare(false)}
        fam={fam}
        members={members}
        isNew={isNew}
        isOwner={isOwner}
        onRegenerate={async () => {
          try {
            const f = await api.regenerateFamCode(fam.id);
            setData((d) => (d ? { ...d, fam: f } : d));
            toast("새 그룹 코드를 만들었어요");
          } catch (e) {
            toast(errorMessage(e));
          }
        }}
      />

      <Sheet open={!!target && !kickOpen} onClose={() => setTarget(null)}>
        {target && (
          <div className="pb-2">
            <div className="flex items-center gap-3">
              <Avatar name={target.nickname} id={target.user_id} size={54} />
              <p className="text-[20px] font-bold">{target.nickname}</p>
            </div>
            <Button variant="ghost" className="mt-5 text-danger" onClick={() => setKickOpen(true)}>
              그룹에서 내보내기
            </Button>
          </div>
        )}
      </Sheet>

      <ConfirmSheet
        open={kickOpen}
        title={`${target?.nickname}님을 내보낼까요?`}
        desc="내보내면 이 그룹의 긴급 알림을 더 이상 주고받지 않아요."
        confirmLabel="내보내기"
        danger
        loading={busy}
        onConfirm={kick}
        onClose={() => {
          setKickOpen(false);
          setTarget(null);
        }}
      />

      <ConfirmSheet
        open={leaveOpen}
        title={`${fam.name}에서 나갈까요?`}
        desc={
          isOwner
            ? nextOwner
              ? `방장은 ${nextOwner.nickname}님에게 넘어가요. 나가면 그룹 멤버의 긴급 알림을 받지 않아요.`
              : "혼자 있는 그룹이라 나가면 그룹이 삭제돼요."
            : "나가면 그룹 멤버의 긴급 알림을 받지 않아요."
        }
        extra={
          <label className="mt-4 flex items-center gap-3 rounded-[3px] bg-ink/5 px-4 py-3 text-[14px]">
            <input type="checkbox" checked={takePhotos} onChange={(e) => setTakePhotos(e.target.checked)} className="size-5 accent-(--t-accent)" />
            스티커북에 내가 붙인 사진도 떼고 나가기
          </label>
        }
        confirmLabel="나가기"
        danger
        loading={busy}
        onConfirm={leave}
        onClose={() => setLeaveOpen(false)}
      />
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <FamDetail />
    </Suspense>
  );
}
