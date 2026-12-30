"use client";

// 16_Receipt 오늘의 영수증
//  - 재료: api.getReceipt() (DB my_receipt: 오늘 걸음 · 목표 · 오늘 맞대기 · 새 친구 · 키링)
//  - 계산: lib/receipt.ts buildReceipt() (보폭 72cm, 1보 0.04kcal, 보너스 규칙)
//  - 걸음이 실시간으로 바뀌면(키링 -> daily_steps) 영수증도 다시 계산

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { loadDayLog, withSong } from "@/lib/day-song";
import { useLoad } from "@/lib/hooks";
import { shareLink, vibrate } from "@/lib/device";
import { reducedMotion, sfx } from "@/lib/sfx";
import { isNativeApp } from "@/lib/native";
import { downloadBlob, shareFileInApp } from "@/lib/share";
import type { MemoTint } from "@/lib/memo";
import { buildReceipt } from "@/lib/receipt";
import { FORMS, slipOf, type SlipForm } from "@/lib/receipt-draw";
import { receiptImage, saveSlip } from "@/lib/receipt-image";
import { useLiveSteps } from "@/components/Steps";
import { SlipPrint } from "@/components/paper/SlipPrint";
import { FormTabs, TintDots } from "@/components/paper/Pickers";
import { Button, ErrorState, Loading, TopBar, cx, useToast } from "@/components/ui";
import { GoalSheet } from "@/components/GoalSheet";
import { errorMessage } from "@/lib/errors";
import { isDone, plansOn } from "@/lib/fairy";
import { GOALS_MAX, GOAL_NAME_MAX, type DayLog, type ReceiptData } from "@/lib/types";

export default function ReceiptPage() {
  const { data, error, loading, reload } = useLoad(async () => {
    const r = await api.getReceipt();
    const { log, songs } = await loadDayLog(r.day);
    if (log) return { r, log, songs, draft: log };
    // 아직 안 적은 날은 페어리에게 적어 둔 오늘 할 일로, 그것도 없으면 지난번 목표를 0%부터 이어서
    const [plans, checks] = await Promise.all([api.listPlans(), api.listChecks(r.day, r.day)]).catch(() => [[], []]);
    const today = plansOn(plans, checks, r.day).slice(0, GOALS_MAX);
    const goals = today.length ? today.map((p) => ({ name: p.title.slice(0, GOAL_NAME_MAX), percent: isDone(checks, p.id, r.day) ? 100 : 0 })) : (await api.lastGoals().catch(() => [])).map((name) => ({ name, percent: 0 }));
    return { r, log, songs, draft: { goals, song: "" } };
  });
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "영수증을 불러오지 못했어요."} onRetry={() => reload()} />;
  return <ReceiptView data={data.r} first={data.log} songs={data.songs} draft={data.draft} />;
}

function ReceiptView({ data, first, songs, draft }: { data: ReceiptData; first: DayLog | null; /** 오늘 다이어리의 BGM */ songs: string[]; draft: DayLog }) {
  const toast = useToast();
  const router = useRouter();
  const { steps } = useLiveSteps({ steps: data.steps });
  const [log, setLog] = useState(first);
  const [writing, setWriting] = useState(false);
  const [saving, setSaving] = useState(false);
  const r = useMemo(() => buildReceipt({ ...data, steps }, undefined, withSong(log, songs)), [data, steps, log, songs]);
  const slip = useMemo(() => slipOf(r), [r]);
  const [form, setForm] = useState<SlipForm>("receipt");
  const [tint, setTint] = useState<MemoTint>("pink");
  const [busy, setBusy] = useState<null | "save" | "share" | "binder">(null);
  const [run, setRun] = useState(0); // 다시 출력

  const [out, setOut] = useState<string | null>(null); // 다 나온 종이
  const turn = `${run}${form}`;

  useEffect(() => {
    const still = reducedMotion();
    if (!still) sfx.printer(2.8);
    const cut = setTimeout(
      () => {
        if (still) return;
        vibrate(30);
      },
      still ? 0 : 3000,
    );
    // 종이를 뜯고 한숨 쉰 다음 펜을 듦
    const pen = setTimeout(() => setOut(turn), still ? 0 : 3420);
    return () => {
      clearTimeout(cut);
      clearTimeout(pen);
    };
  }, [turn]);

  const write = async (next: DayLog) => {
    setSaving(true);
    try {
      await api.saveDayLog(data.day, next);
      setLog(next);
      setWriting(false);
      setRun((n) => n + 1); // 새로 출력
      scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const pickForm = (f: SlipForm) => f !== form && setForm(f);

  const save = async () => {
    setBusy("save");
    const blob = await receiptImage(r, form, tint);
    setBusy(null);
    if (!blob) return toast("이미지를 만들지 못했어요");
    downloadBlob(blob, `pairy-${form}-${r.receiptNo}.png`);
    toast(`${FORMS[form]} 이미지를 저장했어요`);
  };

  const toBinder = async () => {
    setBusy("binder");
    try {
      const blob = await receiptImage(r, form, tint);
      if (!blob) return toast("이미지를 만들지 못했어요");
      const p = await saveSlip(blob);
      router.push(`/binder?slip=${p.id}`);
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const share = async () => {
    setBusy("share");
    try {
      const text = r.done !== null ? `오늘 목표 ${r.done}% 채웠어요. ${r.steps.toLocaleString("ko-KR")}보도 걸었고요` : `오늘 ${r.steps.toLocaleString("ko-KR")}보 걷고 ${r.total.toLocaleString("ko-KR")}P 모았어요${r.achieved ? ". 목표도 채웠어요!" : ""}`;
      const blob = await receiptImage(r, form, tint);
      const file = blob ? new File([blob], "pairy-receipt.png", { type: "image/png" }) : null;
      // 이미지째 공유가 되는 폰(안드로이드 · iOS)은 이미지로, 아니면 링크로
      if (blob && isNativeApp()) {
        await shareFileInApp(blob, "pairy-receipt.png");
      } else if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text }).catch(() => {});
      } else {
        const res = await shareLink({ title: "오늘의 영수증", text, url: window.location.origin });
        if (res === "copied") toast("자랑 문구와 링크를 복사했어요");
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <main className="relative px-5 pb-6">
      <TopBar back="/home" title="오늘의 영수증" className="-mx-5" />

      {/* 영수증 출력구 */}
      <div className="glass relative z-[2] mx-1 h-6 rounded-full p-1.5">
        <div className="h-full rounded-full bg-ink/25 shadow-[inset_0_2px_3px_rgb(0_0_0/0.35)]" />
      </div>

      {/* 한 줄씩 찍혀 나오고, 다 나오면 뜯는 소리 */}
      <div className="receipt-path" key={turn}>
        <div className="receipt-print">
          <article aria-label={`${FORMS[form]}. ${[...r.goals.map((g) => `${g.name} ${g.percent}%`), ...r.usage.map((l) => `${l.label} ${l.value}`), ...r.points.map((l) => `${l.label} ${l.value}`)].join(", ")}, ${r.done === null ? `합계 ${r.total.toLocaleString("ko-KR")}P` : `달성률 ${r.done}%`}${r.song ? `, 추천 음악 ${r.song}` : ""}`} className={cx("relative mx-auto pt-2", form === "receipt" ? "w-[88%]" : "w-full")}>
            <SlipPrint slip={slip} form={form} tint={tint} ready={out === turn} px={form === "receipt" ? 1000 : 1200} />
          </article>
        </div>
      </div>

      <Button className="mt-6" variant="white" onClick={() => setWriting(true)}>
        {log?.goals.length || log?.song ? "목표와 음악 고치기" : "오늘의 목표와 음악 적기"}
      </Button>
      <GoalSheet open={writing} first={log ?? draft} songs={songs} saving={saving} onClose={() => setWriting(false)} onSave={write} />

      <div className="mt-5 space-y-3.5">
        <FormTabs value={form} onChange={pickForm} />
        <TintDots value={tint} onChange={setTint} />
      </div>
      <Button className="mt-6" onClick={toBinder} loading={busy === "binder"} disabled={busy !== null}>
        바인더에 넣기
      </Button>
      <div className="mt-3 flex gap-3">
        <Button variant="white" className="flex-1" onClick={save} loading={busy === "save"} disabled={busy !== null}>
          이미지로 저장
        </Button>
        <Button variant="white" className="flex-1" onClick={share} loading={busy === "share"} disabled={busy !== null}>
          친구에게 자랑
        </Button>
      </div>
      <div className="mt-2 flex justify-center gap-6 text-[14px] text-sub">
        <button className="min-h-11 px-1" onClick={() => setRun((n) => n + 1)}>
          다시 출력
        </button>
        <Link className="flex min-h-11 items-center px-1" href={`/receipt/deco?form=${form}&tint=${tint}`}>
          스티커로 꾸미기
        </Link>
      </div>
    </main>
  );
}
