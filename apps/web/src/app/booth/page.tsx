"use client";

// 같이 찍기 (네컷 포토부스)
//   /booth?with=<친구 번호,친구 번호>   맞대기 · 팸 화면에서 오면 친구가 미리 골라져 있음
//   /booth?for=id-card · pocha        학생증 · 포카에 넣을 사진. 찍은 컷 중 한 장을 골라 돌아감
//   셔터 한 번 -> 컷마다 3초 카운트다운 -> 다 찍으면 확인(컷마다 다시 찍기) -> 꾸미기

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { beep } from "@/lib/device";
import { kstDate } from "@/lib/date";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { canvasBlob, drawCover, loadImage, makeCanvas, resizeFile } from "@/lib/image";
import { BEAUTY_OFF, applyBeauty, isBeautyOff, loadBeauty, prepareFaces, type Beauty } from "@/lib/booth/beauty";
import { newId } from "@/lib/booth/deco";
import { composeStrip } from "@/lib/booth/compose";
import { saveDraft } from "@/lib/booth/draft";
import { SHOT_FOR, giveShot, shotFor } from "@/lib/booth/handoff";
import { CUT_ASPECT, stripLayout, type CutCount } from "@/lib/booth/layout";
import { PATTERN_IDS, type PatternId } from "@/lib/booth/patterns";
import type { Friend, Profile } from "@/lib/types";
import { Button, ErrorState, Loading, Sheet, cx, useToast } from "@/components/ui";
import { IconFace, IconFlip, IconImage, IconUsers } from "@/components/icons";
import { CameraView } from "@/components/booth/CameraView";
import { BoothHeader, Digicam, SkinPicker, useCameraSkin } from "@/components/booth/Digicam";
import { PatternPicker } from "@/components/booth/PatternPicker";
import { PeoplePicker } from "@/components/booth/PeoplePicker";
import { PrintOut } from "@/components/fx/PrintOut";
import { BoothCount, useStrobe } from "@/components/fx/Strobe";
import { useCamera } from "@/components/booth/useCamera";

const LAYOUTS: CutCount[] = [1, 2, 3, 4];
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
  const to = shotFor(sp.get("for"));
  const [chosen, setChosen] = useState(0); // 카드에 넣을 컷
  const [layout, setLayout] = useState<CutCount>(to ? 1 : 4);
  const [frame, setFrame] = useState<PatternId>("crystal");
  const [beauty, setBeauty] = useState<Beauty>(BEAUTY_OFF);
  const [cuts, setCuts] = useState<(Cut | null)[]>([]);
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState<null | "shoot" | "next">(null);
  const { fire, strobe } = useStrobe();
  const [fresh, setFresh] = useState<string | null>(null); // 방금 찍힌 컷
  const [print, setPrint] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [picking, setPicking] = useState(false);
  const [menu, setMenu] = useState(false);
  const [skin, setSkin] = useCameraSkin();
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
  const sheet = stripLayout(layout);
  const nowIndex = cuts.length < layout && next === -1 ? cuts.length : next;

  const finish = async (canvas: HTMLCanvasElement): Promise<Cut> => {
    const original = isBeautyOff(beauty) ? null : await canvasBlob(canvas);
    if (original) await applyBeauty(canvas, beauty).catch(() => {});
    const blob = await canvasBlob(canvas, "image/jpeg", 0.92);
    return { blob, original, url: URL.createObjectURL(blob) };
  };

  /** 다 찍었으면 인화해서 출구로 */
  const develop = async (all: Cut[]) => {
    if (to) return setChosen(0), setPrint(all[0].url);
    const paper = await composeStrip({ cuts: all.map((c) => c.blob), layout, frame, stamps: { date: kstDate().replaceAll("-", "."), steps: null, meet: null } }).catch(() => null);
    if (paper && !stop.current) setPrint(paper.toDataURL("image/jpeg", 0.86));
  };

  /** only 를 주면 그 컷만 다시 찍기 */
  const shoot = async (only?: number) => {
    setBusy("shoot");
    setPrint(null);
    stage.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    const list: (Cut | null)[] = only === undefined ? Array(layout).fill(null) : [...cuts];
    if (only !== undefined) list[only] = null;
    setCuts([...list]);
    try {
      for (let i = 0; i < layout; i++) {
        if (list[i]) continue;
        setFresh(null);
        for (let n = 3; n > 0; n--) {
          setCount(n);
          beep(660, 90);
          await wait(1000);
          if (stop.current) return;
        }
        setCount(null);
        const c = await fire(() => camera.grab(aspect, CUT_WIDTH));
        if (!c) throw new Error("camera");
        list[i] = await finish(c);
        if (stop.current) return;
        setCuts([...list]);
        setFresh(list[i]?.url ?? null);
        await wait(900); // 방금 찍힌 컷을 한 번 보고 다음으로
      }
      await wait(200);
      if (stop.current) return;
      await develop(list as Cut[]);
    } catch {
      toast("사진을 찍지 못했어요. 카메라를 확인해 주세요.");
    } finally {
      setCount(null);
      setFresh(null);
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
      if (list.every(Boolean)) await develop(list as Cut[]);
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

  /** 고른 컷만 카드로 */
  const use = async () => {
    const cut = cuts[chosen];
    if (!cut || !to) return;
    setBusy("next");
    try {
      const img = await loadImage(cut.url);
      const [c, g] = makeCanvas(img.naturalWidth, img.naturalHeight);
      g.drawImage(img, 0, 0);
      if (giveShot(to, c)) router.back();
      else router.replace(SHOT_FOR[to].path);
    } catch (e) {
      toast(errorMessage(e));
      setBusy(null);
    }
  };

  const reset = (l: CutCount) => {
    cuts.forEach((c) => c && URL.revokeObjectURL(c.url));
    setLayout(l);
    setCuts([]);
    setPrint(null);
  };

  const who = names.length ? names.map((f) => f.nickname).join(", ") : null;
  const thumbs = (size: number) => (
    <ol className="flex justify-center gap-2">
      {Array.from({ length: layout }, (_, i) => cuts[i]).map((c, i) => (
        <li
          key={i}
          className={cx("relative overflow-hidden rounded-[6px] bg-[#000]/45 ring-1 ring-[#fff]/60", i === nowIndex && "ring-2 ring-[#ff5fa0]")}
          style={{ height: size, aspectRatio: aspect }}
        >
          {c && (
            <button onClick={() => shoot(i)} disabled={busy !== null || !camera.ready} aria-label={`${i + 1}번째 컷 다시 찍기`} className="size-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.url} alt="" className="size-full object-cover" />
              {busy === null && <span className="absolute inset-x-0 bottom-0 bg-[#1f1a22]/65 py-0.5 text-center text-[11px] font-bold text-[#fff]">다시</span>}
            </button>
          )}
        </li>
      ))}
    </ol>
  );

  return (
    <main className={cx("min-h-dvh px-5 pb-5", print && "print-wall")}>
      <BoothHeader current="/booth" to={to} />
      {strobe}

      {print && to && (
        <div className="pt-2">
          <PrintOut src={cuts[chosen]?.url ?? print} alt="카드에 넣을 사진" aspect={aspect} maxHeight="50dvh" />
          {layout > 1 && (
            <div role="radiogroup" aria-label="넣을 컷 고르기" className="mt-3 flex justify-center gap-2">
              {cuts.map(
                (c, i) =>
                  c && (
                    <button key={i} role="radio" aria-checked={chosen === i} aria-label={`${i + 1}번째 컷`} onClick={() => setChosen(i)} className={cx("overflow-hidden rounded-[8px]", chosen === i ? "ring-[3px] ring-(--t-accent)" : "opacity-70")} style={{ height: 76, aspectRatio: aspect }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.url} alt="" className="size-full object-cover" />
                    </button>
                  ),
              )}
            </div>
          )}
          <div className="mt-5 flex gap-3">
            <Button variant="white" className="flex-1" onClick={() => reset(layout)} disabled={busy !== null}>
              다시 찍기
            </Button>
            <Button className="flex-[1.6]" onClick={use} loading={busy === "next"} disabled={busy !== null}>
              {SHOT_FOR[to].name}에 넣기
            </Button>
          </div>
        </div>
      )}
      {print && !to && (
        <div className="pt-2">
          <PrintOut src={print} alt="방금 찍은 사진" aspect={sheet.width / sheet.height} maxHeight={layout === 3 ? "58dvh" : "50dvh"} />
          <div className="mt-1">{thumbs(76)}</div>
          <div className="mt-5 flex gap-3">
            <Button variant="white" className="flex-1" onClick={() => reset(layout)} disabled={busy !== null}>
              처음부터
            </Button>
            <Button className="flex-[1.6]" onClick={decorate} loading={busy === "next"} disabled={busy !== null}>
              꾸미러 가기
            </Button>
          </div>
        </div>
      )}

      {/* 사진이 나와도 카메라는 켜 둬야 다시 찍기가 바로 됨 */}
      <div ref={stage} className={cx("relative -mx-3", busy === "shoot" && "z-[42]", print && "hidden")}>
        <div aria-hidden className="booth-room" data-on={busy === "shoot" || undefined} />
        <Digicam
          skin={skin}
          aspect={aspect}
          shooting={busy === "shoot"}
          ready={camera.ready}
          shutterLabel={done ? "처음부터 다시 찍기" : "찍기 시작"}
          onShutter={() => shoot()}
          onMenu={() => setMenu(true)}
          pad={{
            up: { label: "뒤집기", icon: <IconFlip />, onClick: camera.flip },
            left: { label: "갤러리", icon: <IconImage />, onClick: () => file.current?.click() },
            right: { label: "뽀샵", icon: <IconFace />, href: "/booth/beauty", on: !isBeautyOff(beauty) },
            down: { label: "친구", icon: <IconUsers />, onClick: () => setPicking(true), on: names.length > 0 },
          }}
          slide={{ label: "컷 수", value: layout, options: LAYOUTS.map((l) => ({ id: l, label: `${l}컷` })), onChange: reset }}
          osd={
            <>
              {count === null && !fresh && <span className="dc-focus" />}
              <span className="absolute top-2 left-2.5 max-w-[60%] truncate">{who ?? "SELF"}</span>
              <span className="absolute top-2 right-2.5 tabular-nums">{busy === "shoot" ? `${Math.min(layout, cuts.filter(Boolean).length + 1)}/${layout}` : "3s"}</span>
              <span className="dc-date absolute right-2.5 bottom-2">{kstDate().slice(2).replaceAll("-", " ")}</span>
              {cuts.some(Boolean) && layout > 1 && <span className="absolute inset-x-0 bottom-8">{thumbs(58)}</span>}
            </>
          }
        >
          <CameraView camera={camera} aspect={aspect} beauty={beauty} className="rounded-none" onFaces={(n) => setModelMissing(n === -1)}>
            {count !== null && <BoothCount n={count} />}
            {fresh && (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={fresh} src={fresh} alt="" className="develop absolute inset-0 size-full object-cover" />
            )}
          </CameraView>
        </Digicam>
      </div>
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
      {modelMissing && !isBeautyOff(beauty) && !print && <p className="mt-3 text-center text-[12px] text-sub">얼굴 보정을 불러오지 못해서 밝기만 보정하고 있어요</p>}
      {done && !print && !to && busy === null && (
        <Button className="mt-4" onClick={decorate}>
          꾸미러 가기
        </Button>
      )}

      <Sheet open={menu} onClose={() => setMenu(false)}>
        <h3 className="mb-2 text-[17px] font-bold">프레임</h3>
        <PatternPicker ids={PATTERN_IDS} value={frame} onChange={setFrame} />
        <h3 className="mt-5 mb-2.5 text-[17px] font-bold">카메라 색</h3>
        <SkinPicker value={skin} onChange={setSkin} />
        <Button className="mt-6 mb-2" onClick={() => setMenu(false)}>
          다 골랐어요
        </Button>
      </Sheet>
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
