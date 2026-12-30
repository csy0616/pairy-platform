"use client";

// 신고 · 차단: 친구 · 명함 · 사진 · 스티커북에서 같은 시트를 씀

import { useState } from "react";
import { REPORT_REASONS, type ReportKind, type ReportReason } from "@pairy/shared";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { Button, ConfirmSheet, Sheet, cx, useToast } from "./ui";
import { IconCheck } from "./icons";

export type SafetyTarget = { userId: string; nickname: string; kind: ReportKind; contentId?: string };

export function SafetyMenu({ target, onClose, onBlocked }: { target: SafetyTarget | null; onClose: () => void; onBlocked?: () => void }) {
  const toast = useToast();
  const [step, setStep] = useState<"menu" | "report" | "block">("menu");
  const [busy, setBusy] = useState(false);
  const close = () => {
    setStep("menu");
    onClose();
  };
  const what = target?.kind === "photo" ? "사진" : target?.kind === "book_item" ? "붙인 것" : target?.kind === "post" ? "글" : target?.kind === "book_comment" || target?.kind === "post_comment" ? "댓글" : "사용자";

  const block = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await api.blockUser(target.userId);
      toast(`${target.nickname}님을 차단했어요`);
      close();
      onBlocked?.();
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Sheet open={!!target && step === "menu"} onClose={close}>
        <h3 className="text-[18px] font-bold">{target?.nickname}님</h3>
        <div className="mt-2 divide-y divide-ink/5 pb-2">
          <button onClick={() => setStep("report")} className="flex h-14 w-full items-center text-[16px] font-bold">
            {what} 신고하기
          </button>
          <button onClick={() => setStep("block")} className="flex h-14 w-full items-center text-[16px] font-bold text-danger">
            차단하기
          </button>
        </div>
      </Sheet>
      <Sheet open={!!target && step === "report"} onClose={close}>
        {target && <ReportForm target={target} what={what} onDone={close} />}
      </Sheet>
      <ConfirmSheet
        open={!!target && step === "block"}
        title={`${target?.nickname}님을 차단할까요?`}
        desc="친구가 끊기고, 서로 다시 친구 요청을 보낼 수 없어요. 상대에게는 알리지 않아요. 같은 팸에 있으면 긴급 알림은 계속 오가요."
        confirmLabel="차단하기"
        danger
        loading={busy}
        onConfirm={block}
        onClose={close}
      />
    </>
  );
}

function ReportForm({ target, what, onDone }: { target: SafetyTarget; what: string; onDone: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!reason) return;
    setBusy(true);
    try {
      await api.report({ kind: target.kind, targetId: target.userId, contentId: target.contentId, reason, detail });
      toast("신고를 보냈어요. 확인하고 조치할게요.");
      onDone();
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };
  return (
    <div className="pb-2">
      <h3 className="text-[20px] font-bold">{what} 신고</h3>
      <p className="mt-1 text-[14px] text-sub">누가 신고했는지 상대에게 알리지 않아요</p>
      <div role="radiogroup" aria-label="신고 이유" className="mt-3">
        {(Object.keys(REPORT_REASONS) as ReportReason[]).map((r) => (
          <button key={r} role="radio" aria-checked={reason === r} onClick={() => setReason(r)} className="flex h-12 w-full items-center gap-3 text-left text-[15px]">
            <span className={cx("flex size-6 items-center justify-center rounded-full", reason === r ? "accent-fill text-white" : "ring-2 ring-ink/15 ring-inset")}>{reason === r && <IconCheck size={14} />}</span>
            {REPORT_REASONS[r]}
          </button>
        ))}
      </div>
      <textarea
        aria-label="자세한 내용 (선택)"
        placeholder="더 알려 줄 내용이 있으면 적어 주세요 (선택)"
        value={detail}
        maxLength={500}
        rows={2}
        onChange={(e) => setDetail(e.target.value)}
        className="mt-2 w-full resize-none rounded-[16px] bg-ink/5 p-4 text-[15px] outline-none focus:ring-2 focus:ring-(--t-accent)"
      />
      <Button className="mt-4" onClick={send} loading={busy} disabled={!reason}>
        신고 보내기
      </Button>
    </div>
  );
}
