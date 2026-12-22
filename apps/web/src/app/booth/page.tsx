"use client";

// 같이 찍기 (네컷 포토부스)
//   /booth?with=<친구 번호,친구 번호>   맞대기 · 팸 화면에서 오면 친구가 미리 골라져 있음
//   셔터 한 번 -> 컷마다 3초 카운트다운 -> 다 찍으면 확인(컷마다 다시 찍기) -> 꾸미기

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { vibrate, beep } from "@/lib/device";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { canvasBlob, drawCover, makeCanvas, resizeFile } from "@/lib/image";
import { BEAUTY_OFF, applyBeauty, isBeautyOff, loadBeauty, prepareFaces, type Beauty } from "@/lib/booth/beauty";
import { newId } from "@/lib/booth/deco";
import { saveDraft } from "@/lib/booth/draft";
import { CUT_ASPECT, type CutCount } from "@/lib/booth/layout";
import { PATTERN_IDS, type PatternId } from "@/lib/booth/patterns";
import type { Friend, Profile } from "@/lib/types";
import { Button, ErrorState, Loading, TopBar, cx, useToast } from "@/components/ui";
import { IconFlip, IconUsers } from "@/components/icons";
import { BoothTabs } from "@/components/booth/BoothTabs";
import { CameraView } from "@/components/booth/CameraView";
import { PatternPicker } from "@/components/booth/PatternPicker";
import { PeoplePicker } from "@/components/booth/PeoplePicker";
import { useCamera } from "@/components/booth/useCamera";

const LAYOUTS: CutCount[] = [1, 2, 4];
const CUT_WIDTH = 1104;
type Cut = { blob: Blob; original: Blob | null; url: string };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function BoothLoader() {
  const { data, error, loading, reload } = useLoad(async () => {
    const [me, friends, steps] = await Promise.all([api.getMe(), api.listFriends(), api.getSteps()]);
    return { me, friends: friends.filter((f) => f.status === "accepted"), steps: steps.today };
  });
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "불러오지 못했어요."} onRetry={() => reload()} />;
  return <Booth {...data} />;
}

function Booth({ me, friends, steps }: { me: Profile; friends: Friend[]; steps: number }) {
  const router = useRouter();
  const toast = useToast();
  const sp = useSearchParams();
  const camera = useCamera();
  const [people, setPeople] = useState<string[]>(() => {
    const codes = (sp.get("with") ?? "").toUpperCase().split(",");
    return friends.filter((f) => codes.includes(f.friend_code)).map((f) => f.friend_id);
  });
  const [layout, setLayout] = useState<CutCount>(4);
  const [frame, setFrame] = useState<PatternId>("mintdot");
  const [beauty, setBeauty] = useState<Beauty>(BEAUTY_OFF);
  const [cuts, setCuts] = useState<(Cut | null)[]>([]);
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState<null | "shoot" | "next">(null);
  const [flash, setFlash] = useState(false);
  const [picking, setPicking] = useState(false);
  const [modelMissing, setModelMissing] = useState(false);
  const stop = useRef(false);
  const file = useRef<HTMLInputElement>(null);
  const aspect = CUT_ASPECT[layout];

  useEffect(() => {
    const t = setTimeout(() => {
      const b = loadBeauty();
      setBeauty(b);
      if (!isBeautyOff(b)) prepareFaces(); // 첫 컷에서 기다리지 않게 미리
    }, 0);
    stop.current = false;
    return () => {
      clearTimeout(t);
      stop.current = true;
    };
  }, []);

  const names = friends.filter((f) => people.includes(f.friend_id));
  const next = cuts.findIndex((c) => !c);
  const done = cuts.length === layout && next === -1;
  const nowIndex = cuts.length < layout && next === -1 ? cuts.length : next;

  const finish = async (canvas: HTMLCanvasElement): Promise<Cut> => {
    const original = isBeautyOff(beauty) ? null : await canvasBlob(canvas);
    if (original) await applyBeauty(canvas, beauty).catch(() => {});
    const blob = await canvasBlob(canvas, "image/jpeg", 0.92);
    return { blob, original, url: URL.createObjectURL(blob) };
  };

  /** only 를 주면 그 컷만 다시 찍기 */
  const shoot = async (only?: number) => {
    setBusy("shoot");
    const list: (Cut | null)[] = only === undefined ? Array(layout).fill(null) : [...cuts];
    if (only !== undefined) list[only] = null;
    setCuts([...list]);
    try {
      for (let i = 0; i < layout; i++) {
        if (list[i]) continue;
        for (let n = 3; n > 0; n--) {
          setCount(n);
          beep(660, 90);
          await wait(1000);
          if (stop.current) return;
        }
        setCount(null);
        const c = camera.grab(aspect, CUT_WIDTH);
        if (!c) throw new Error("camera");
        beep(1100, 160);
        vibrate(40);
        setFlash(true);
        setTimeout(() => setFlash(false), 140);
        list[i] = await finish(c);
        if (stop.current) return;
        setCuts([...list]);
        await wait(450);
      }
    } catch {
      toast("사진을 찍지 못했어요. 카메라를 확인해 주세요.");
    } finally {
      setCount(null);
      setBusy(null);
    }
  };

  /** 카메라 대신 갤러리에서: 고른 순서대로 빈 칸을 채움 */
  const fromFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy("shoot");
    const list: (Cut | null)[] = Array.from({ length: layout }, (_, i) => cuts[i] ?? null);
    if (list.every(Boolean)) list.fill(null);
    try {
      for (const f of files) {
        const i = list.indexOf(null);
        if (i < 0) break;
        const src = await resizeFile(f, 2000);
        const [c, g] = makeCanvas(CUT_WIDTH, CUT_WIDTH / aspect);
        drawCover(g, src, 0, 0, c.width, c.height);
        list[i] = await finish(c);
      }
      setCuts(list);
    } catch {
      toast("이 사진은 열 수 없어요");
    } finally {
      setBusy(null);
    }
  };

  const decorate = async () => {
    setBusy("next");
    try {
      const all = cuts as Cut[];
      const id = newId();
      await saveDraft({
        id,
        cuts: all.map((c) => c.blob),
        originals: all.some((c) => c.original) ? all.map((c) => c.original ?? c.blob) : [],
        layout,
        frame,
        people: names.map((f) => ({ user_id: f.friend_id, nickname: f.nickname })),
        myName: me.nickname,
        steps,
        meetCount: names.length === 1 ? names[0].meet_count : null,
        takenAt: new Date().toISOString(),
      });
      router.push(`/booth/${id}/edit`);
    } catch (e) {
      toast(errorMessage(e));
      setBusy(null);
    }
  };

  const reset = (l: CutCount) => {
    cuts.forEach((c) => c && URL.revokeObjectURL(c.url));
    setLayout(l);
    setCuts([]);
  };

  return (
    <main className="px-5 pb-8">
      <TopBar
        back="/home"
        title="같이 찍기"
        className="-mx-5"
        right={
          <Link href="/photos" className="px-1 text-[15px] font-bold text-violet">
            앨범
          </Link>
        }
      />
      <BoothTabs current="/booth" />

      <div className="relative mx-auto" style={{ maxWidth: aspect > 1 ? undefined : "min(100%, 44dvh)" }}>
        <CameraView camera={camera} aspect={aspect} beauty={beauty} onFaces={(n) => setModelMissing(n === -1)}>
          {count !== null && (
            <span aria-live="assertive" className="absolute inset-0 flex items-center justify-center text-[120px] font-bold text-[#fff] [text-shadow:0_4px_24px_rgb(0_0_0/0.5)]">
              {count}
            </span>
          )}
          {flash && <span className="absolute inset-0 bg-[#fff]" />}
          {busy === "shoot" && (
            <span className="absolute top-3 right-3 rounded-full bg-[#1f1a22]/60 px-3 py-1 text-[13px] font-bold text-[#fff] tabular-nums">
              {Math.min(layout, cuts.filter(Boolean).length + 1)}/{layout}
            </span>
          )}
          {!busy && (
            <button aria-label="카메라 앞뒤 바꾸기" onClick={camera.flip} className="absolute right-3 bottom-3 flex size-11 items-center justify-center rounded-full bg-[#1f1a22]/50 text-[#fff]">
              <IconFlip size={22} />
            </button>
          )}
        </CameraView>
      </div>

      {cuts.length > 0 && (
        <ol className="mt-3 flex justify-center gap-2">
          {Array.from({ length: layout }, (_, i) => cuts[i]).map((c, i) => (
            <li key={i} className={cx("relative overflow-hidden rounded-[10px] bg-ink/10", i === nowIndex && "ring-2 ring-(--t-accent)")} style={{ height: 84, aspectRatio: aspect }}>
              {c && (
                <button onClick={() => shoot(i)} disabled={busy !== null || !camera.ready} aria-label={`${i + 1}번째 컷 다시 찍기`} className="size-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.url} alt="" className="size-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-[#1f1a22]/60 py-0.5 text-[10px] font-bold text-[#fff]">다시</span>
                </button>
              )}
            </li>
          ))}
        </ol>
      )}

      <div className="mt-4 flex items-center justify-between gap-2">
        <button onClick={() => setPicking(true)} disabled={busy !== null} className="glass flex h-11 min-w-0 items-center gap-2 rounded-full px-4 text-[14px] font-bold">
          <IconUsers size={18} className="shrink-0" />
          <span className="truncate">{names.length ? names.map((f) => f.nickname).join(", ") : "친구 고르기"}</span>
        </button>
        <div className="glass flex shrink-0 rounded-full p-1">
          {LAYOUTS.map((l) => (
            <button key={l} aria-pressed={layout === l} disabled={busy !== null} onClick={() => reset(l)} className={cx("h-9 rounded-full px-3 text-[13px] font-bold", layout === l ? "bg-ink/10" : "text-sub")}>
              {l}컷
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-7">
        <Link href="/booth/beauty" className="glass flex size-14 flex-col items-center justify-center rounded-full text-[13px] font-bold">
          뽀샵
          <span className="text-[10px] font-medium text-sub">{isBeautyOff(beauty) ? "꺼짐" : "켜짐"}</span>
        </Link>
        <button
          aria-label={done ? "처음부터 다시 찍기" : "찍기 시작"}
          onClick={() => shoot()}
          disabled={busy !== null || !camera.ready}
          className="accent-fill flex size-[76px] items-center justify-center rounded-full ring-4 ring-(--t-accent)/25 transition active:scale-95 disabled:opacity-40"
        >
          <span className="size-[60px] rounded-full border-[3px] border-white" />
        </button>
        <button onClick={() => file.current?.click()} disabled={busy !== null} className="glass flex size-14 items-center justify-center rounded-full text-[13px] font-bold">
          갤러리
        </button>
        <input
          ref={file}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const f = e.target.files;
            fromFiles(f).finally(() => (e.target.value = ""));
          }}
        />
      </div>
      {modelMissing && !isBeautyOff(beauty) && <p className="mt-3 text-center text-[12px] text-sub">얼굴 보정을 불러오지 못해서 밝기만 보정하고 있어요</p>}

      {done ? (
        <Button className="mt-5" onClick={decorate} loading={busy === "next"} disabled={busy !== null}>
          꾸미러 가기
        </Button>
      ) : (
        <>
          <h2 className="mt-5 mb-1 text-[15px] font-bold">프레임</h2>
          <PatternPicker ids={PATTERN_IDS} value={frame} onChange={setFrame} />
        </>
      )}

      <PeoplePicker open={picking} friends={friends} picked={people} onChange={setPeople} onClose={() => setPicking(false)} />
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <BoothLoader />
    </Suspense>
  );
}
