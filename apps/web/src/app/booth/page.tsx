"use client";

// 같이 찍기 (네컷 포토부스)
//   /booth?with=<친구 번호,친구 번호>   맞대기 · 그룹 화면에서 오면 친구가 미리 골라져 있음
//   /booth?for=id-card · pocha        학생증 · 포카에 넣을 사진. 찍은 컷 중 한 장을 골라 돌아감
//   셔터 한 번 -> 컷마다 3초 카운트다운 -> 다 찍으면 확인(컷마다 다시 찍기) -> 꾸미기

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { backOver, useBackStep } from "@/lib/back-step";
import { api } from "@/lib/api";
import { kstDate } from "@/lib/date";
import { toMiddle } from "@/lib/scroll";
import { sfx } from "@/lib/sfx";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { canvasBlob, drawCover, loadImage, makeCanvas, resizeFile } from "@/lib/image";
import { BEAUTY_OFF, applyBeauty, isBeautyOff, loadBeauty, prepareFaces, type Beauty } from "@/lib/booth/beauty";
import { newId } from "@/lib/booth/deco";
import { loadFilter } from "@/lib/booth/recommend";
import { applyTone, type ToneId } from "@/lib/booth/tone";
import { composeStrip } from "@/lib/booth/compose";
import { saveDraft } from "@/lib/booth/draft";
import { SHOT_FOR, giveShot, shotFor } from "@/lib/booth/handoff";
import { FRONTS, FRONT_COLORS, FRONT_GROUPS, type FrontColor, type FrontId } from "@/lib/booth/front";
import { LAYOUTS, layoutsOf, stripLayout, turnOf, turned, type LayoutId } from "@/lib/booth/layout";
import { PATTERNS, PATTERN_GROUPS, patternThumb, type PatternId } from "@/lib/booth/patterns";
import type { Friend, Profile } from "@/lib/types";
import { Button, ErrorState, Loading, Sheet, cx, useToast } from "@/components/ui";
import { LineFace, LineGrid, LineImage, LineUsers } from "@/components/booth/LineIcons";
import { useHideNav } from "@/components/BottomNav";
import { CameraView } from "@/components/booth/CameraView";
import { CutOrder } from "@/components/booth/CutOrder";
import { BoothHeader, Digicam } from "@/components/booth/Digicam";
import { SkinPicker } from "@/components/booth/SkinPicker";
import { CAMERA_SKINS, useCameraSkin } from "@/lib/booth/camera-skin";
import { COLOR_LABEL, FrontPicker } from "@/components/booth/FramePanel";
import { FrontOverlay, FrontThumb, useFrontThumbs } from "@/components/booth/FrontOverlay";
import { PatternPicker, useIsClient } from "@/components/booth/PatternPicker";
import { PeoplePicker } from "@/components/booth/PeoplePicker";
import { PrintOut } from "@/components/fx/PrintOut";
import { BoothCount, useStrobe } from "@/components/fx/Strobe";
import { useCamera } from "@/components/booth/useCamera";

const CUT_WIDTH = 1104;
/** blob 필터를 입히기 전 · shown 필터까지 입힌 것(화면과 인화에 씀) */
type Cut = { blob: Blob; original: Blob | null; shown: Blob; url: string };
/** 옆줄에 나오는 순서 */
const RAIL = FRONT_GROUPS.flatMap((g) => g.items);
const PAPERS = PATTERN_GROUPS.flatMap((g) => g.items);
const PARTS = { front: "프레임", paper: "종이" } as const;
type Part = keyof typeof PARTS;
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
  const [layout, setLayout] = useState<LayoutId>(to ? "t1" : "t4");
  const [frame, setFrame] = useState<PatternId>("white");
  const { skin } = useCameraSkin();
  const [pick, setFront] = useState<{ front: FrontId; frontColor?: FrontColor }>({ front: "none" });
  const front = { front: pick.front, frontColor: pick.frontColor ?? CAMERA_SKINS[skin].front }; // 색을 안 골랐으면 카메라에 맞춤
  const [beauty, setBeauty] = useState<Beauty>(BEAUTY_OFF);
  const [filter, setFilter] = useState<ToneId>("none");
  const [cuts, setCuts] = useState<(Cut | null)[]>([]);
  const [last, setLast] = useState<{ layout: LayoutId; cuts: (Cut | null)[]; print: string | null } | null>(null); // 다시 찍으러 가기 전의 것
  const [ordering, setOrdering] = useState(false); // 컷 순서를 바꾸는 중
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState<null | "shoot" | "next">(null);
  useHideNav(busy === "shoot");
  const { fire, strobe } = useStrobe();
  const [fresh, setFresh] = useState<string | null>(null); // 방금 찍힌 컷
  const [print, setPrint] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [picking, setPicking] = useState(false);
  const [part, setPart] = useState<Part>("front"); // 옆줄에서 고르는 것
  const [all, setAll] = useState<Part | "booth" | null>(null); // 전체 보기에서 펼친 탭
  const client = useIsClient();
  const [modelMissing, setModelMissing] = useState(false);
  const stop = useRef(false);
  const run = useRef(0); // 몇 번째 촬영인지. 도중에 뒤로 가면 앞 촬영은 버림
  const file = useRef<HTMLInputElement>(null);
  const { cuts: total, aspect } = LAYOUTS[layout];
  const turn = turnOf(layout);
  const thumbsOf = useFrontThumbs(front.frontColor, aspect);

  useEffect(() => {
    const t = setTimeout(() => {
      const b = loadBeauty();
      setBeauty(b);
      setFilter(loadFilter());
      setBusy(null); // 꾸미러 갔다가 뒤로 돌아온 경우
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
  const done = cuts.length === total && next === -1;
  const sheet = stripLayout(layout);
  const nowIndex = cuts.length < total && next === -1 ? cuts.length : next;

  const finish = async (canvas: HTMLCanvasElement): Promise<Cut> => {
    const original = isBeautyOff(beauty) ? null : await canvasBlob(canvas);
    if (original) await applyBeauty(canvas, beauty).catch(() => {});
    const blob = await canvasBlob(canvas, "image/jpeg", 0.92);
    let shown = blob;
    if (filter !== "none") {
      applyTone(canvas, filter);
      shown = await canvasBlob(canvas, "image/jpeg", 0.92);
    }
    return { blob, original, shown, url: URL.createObjectURL(shown) };
  };

  /** 다 찍었으면 인화해서 출구로 */
  const develop = async (all: Cut[]) => {
    if (to) return setChosen(0), setPrint(all[0].url);
    const paper = await composeStrip({ cuts: all.map((c) => c.shown), layout, frame, ...front, stamps: { date: kstDate().replaceAll("-", "."), steps: null, meet: null } }).catch(() => null);
    if (paper && !stop.current) setPrint(paper.toDataURL("image/jpeg", 0.86));
  };

  /** only 를 주면 그 컷만 다시 찍기 */
  const shoot = async (only?: number) => {
    const mine = ++run.current;
    const dead = () => stop.current || run.current !== mine;
    setBusy("shoot");
    setPrint(null);
    stage.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    const list: (Cut | null)[] = only === undefined ? Array(total).fill(null) : [...cuts];
    if (only !== undefined) list[only] = null;
    setCuts([...list]);
    try {
      for (let i = 0; i < total; i++) {
        if (list[i]) continue;
        setFresh(null);
        for (let n = 3; n > 0; n--) {
          setCount(n);
          sfx.count(n);
          await wait(1000);
          if (dead()) return;
        }
        setCount(null);
        const c = await fire(() => camera.grabSharp(aspect, CUT_WIDTH));
        if (!c) throw new Error("camera");
        list[i] = await finish(c);
        if (dead()) return;
        setCuts([...list]);
        setFresh(list[i]?.url ?? null);
        await wait(900); // 방금 찍힌 컷을 한 번 보고 다음으로
      }
      await wait(200);
      if (dead()) return;
      await develop(list as Cut[]);
    } catch {
      if (!dead()) toast("사진을 찍지 못했어요. 카메라를 확인해 주세요.");
    } finally {
      if (run.current === mine) {
        setCount(null);
        setFresh(null);
        setBusy(null);
      }
    }
  };

  /** 카메라 대신 갤러리에서: 고른 순서대로 빈 칸을 채움 */
  const fromFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy("shoot");
    const list: (Cut | null)[] = Array.from({ length: total }, (_, i) => cuts[i] ?? null);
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

  const opened = useRef<{ id: string; now: unknown[] } | null>(null);
  const decorate = async () => {
    setBusy("next");
    try {
      const all = cuts as Cut[];
      // 꾸미다가 뒤로 와서 아무것도 안 바꿨으면 꾸미던 것을 그대로 다시 엶
      const now = [...all.map((c) => c.blob), layout, frame, front.front, front.frontColor, filter];
      const was = opened.current;
      if (was && was.now.length === now.length && was.now.every((v, i) => v === now[i])) return router.push(`/booth/${was.id}/edit`);
      const id = newId();
      opened.current = { id, now };
      await saveDraft({
        id,
        cuts: all.map((c) => c.blob),
        originals: all.some((c) => c.original) ? all.map((c) => c.original ?? c.blob) : [],
        layout,
        frame,
        ...front,
        tone: filter,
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
      if (giveShot(to, c)) backOver();
      else router.replace(SHOT_FOR[to].path);
    } catch (e) {
      toast(errorMessage(e));
      setBusy(null);
    }
  };

  const reset = (l: LayoutId) => {
    run.current++; // 찍는 중이었으면 멈춤
    if (cuts.some(Boolean)) {
      last?.cuts.forEach((c) => c && !cuts.includes(c) && URL.revokeObjectURL(c.url));
      setLast({ layout, cuts, print }); // 다시 보러 돌아올 수 있게
    }
    setLayout(l);
    setCuts([]);
    setPrint(null);
    setOrdering(false);
  };
  const revive = () => {
    if (!last) return;
    setLayout(last.layout);
    setCuts(last.cuts);
    if (last.print) setPrint(last.print);
    setLast(null);
  };
  useBackStep(cuts.some(Boolean), () => {
    reset(layout);
    setCount(null);
    setFresh(null);
    setBusy(null);
  });
  const swap = (a: number, b: number) => {
    const list = [...cuts] as Cut[];
    [list[a], list[b]] = [list[b], list[a]];
    setCuts(list);
    develop(list);
  };

  const who = names.length ? names.map((f) => f.nickname).join(", ") : null;
  const thumbs = (size: number) => (
    <ol className="flex justify-center gap-2">
      {Array.from({ length: total }, (_, i) => cuts[i]).map((c, i) => (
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
    <main className={cx("px-5", print && "deck min-h-dvh pb-5")}>
      <BoothHeader current="/booth" to={to} />
      {strobe}
      {last && !cuts.some(Boolean) && busy === null && (
        <div className="flex justify-center pb-2">
          <button onClick={revive} className="key key-sm h-11 px-4 text-[14px] font-semibold">
            방금 찍은 사진으로 돌아가기
          </button>
        </div>
      )}

      {print && to && (
        <div className="pt-2">
          <PrintOut src={cuts[chosen]?.url ?? print} alt="카드에 넣을 사진" aspect={aspect} maxHeight="50dvh" />
          {total > 1 && (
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
          <PrintOut src={print} alt="방금 찍은 사진" aspect={sheet.width / sheet.height} maxHeight={sheet.width / sheet.height < 0.55 ? "58dvh" : "50dvh"} />
          <div className="mt-1">
            {ordering && <CutOrder urls={(cuts as Cut[]).map((c) => c.url)} aspect={aspect} size={total > 4 ? 60 : 76} onSwap={swap} />}
            <div hidden={ordering}>{thumbs(total > 4 ? 60 : 76)}</div>
          </div>
          {total > 1 && (
            <div className="mt-2 flex min-h-11 items-center justify-center gap-3">
              {ordering && <p className="text-[13px] text-sub">끌거나 두 컷을 차례로 눌러요</p>}
              <button aria-pressed={ordering} onClick={() => setOrdering(!ordering)} disabled={busy !== null} className={cx("key-sm h-11 px-4 text-[13px] font-semibold", ordering ? "grad-primary key-down" : "key")}>
                {ordering ? "이 순서로" : "순서 바꾸기"}
              </button>
            </div>
          )}
          <div className="mt-3 flex gap-3">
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
      <div ref={stage} className={cx("relative -mx-5 -mb-5", busy === "shoot" && "z-[42]", print && "hidden")}>
        <div aria-hidden className="booth-room" data-on={busy === "shoot" || undefined} />
        <Digicam
          skin={skin}
          aspect={aspect}
          shooting={busy === "shoot"}
          ready={camera.ready}
          shutterLabel={done ? "처음부터 다시 찍기" : "찍기 시작"}
          onShutter={() => shoot()}
          onFlip={camera.flip}
          left={[
            { label: "갤러리", icon: <LineImage />, onClick: () => file.current?.click() },
            { label: "친구", icon: <LineUsers />, onClick: () => setPicking(true), on: names.length > 0 },
          ]}
          right={[
            { label: "뽀샵", icon: <LineFace />, href: "/booth/beauty", on: !isBeautyOff(beauty) || filter !== "none" },
            { label: to ? "카메라" : "전체 보기", icon: <LineGrid />, onClick: () => setAll(to ? "booth" : part) },
          ]}
          slide={{ label: "컷 수", value: layout, options: layoutsOf(turn).map((id) => ({ id, label: LAYOUTS[id].label })), onChange: reset }}
          turn={{ value: turn, onChange: (t) => reset(turned(layout, t)) }}
          paper={to ? undefined : patternThumb(frame)}
          rail={
            to
              ? undefined
              : {
                  head: (
                    <div className="pm-heads">
                      <div role="radiogroup" aria-label="고를 것" className="contents">
                        {(Object.keys(PARTS) as Part[]).map((p) => (
                          <button key={p} role="radio" aria-checked={part === p} disabled={busy !== null} onClick={() => setPart(p)} className="pm-head">
                            {PARTS[p]}
                          </button>
                        ))}
                      </div>
                    </div>
                  ),
                  list:
                    part === "paper" ? (
                      client &&
                      PAPERS.map((id) => (
                        <button key={`${id}-${turn}`} aria-label={`${PATTERNS[id].label} 종이`} aria-pressed={frame === id} ref={id === frame ? toMiddle : undefined} disabled={busy !== null} onClick={() => setFrame(id)} className="p-[6px]">
                          <span className={cx("tile block size-11 bg-cover bg-center", frame === id && "is-on")} style={{ backgroundImage: `url(${patternThumb(id)})` }} />
                        </button>
                      ))
                    ) : (
                      <>
                        <button
                          aria-label={`프레임 색 바꾸기, 지금 ${COLOR_LABEL[front.frontColor]}`}
                          disabled={busy !== null || front.front === "none"}
                          onClick={() => {
                            const colors = Object.keys(FRONT_COLORS) as FrontColor[];
                            setFront({ ...front, frontColor: colors[(colors.indexOf(front.frontColor) + 1) % colors.length] });
                          }}
                          className="flex size-11 items-center justify-center disabled:hidden"
                        >
                          <span className="bead size-8" style={{ background: FRONT_COLORS[front.frontColor] }} />
                        </button>
                        {RAIL.map((id) => (
                          <button key={`${id}-${turn}`} aria-label={`${FRONTS[id].label} 프레임`} aria-pressed={front.front === id} ref={id === front.front ? toMiddle : undefined} disabled={busy !== null} onClick={() => setFront({ ...front, front: id })} className="p-[7px]">
                            <FrontThumb src={thumbsOf[id]} aspect={aspect} on={front.front === id} height={aspect > 1 ? 42 : 62} />
                          </button>
                        ))}
                      </>
                    ),
                }
          }
          osd={
            <>
              {count === null && !fresh && <span className="pm-focus" />}
              {who && <span className="paper-label absolute bottom-2 left-1/2 max-w-[70%] -translate-x-1/2 truncate font-sans text-[12px] [text-shadow:none]">{who}</span>}
              {busy === "shoot" && total > 1 && <span className="absolute top-2 right-3 tabular-nums">{`${Math.min(total, cuts.filter(Boolean).length + 1)}/${total}`}</span>}
              {modelMissing && !isBeautyOff(beauty) && busy === null && <span className="paper-label absolute top-12 left-1/2 w-max max-w-[86%] -translate-x-1/2 font-sans text-[12px] [text-shadow:none]">얼굴 인식 파일을 못 받아서 밝기만 보정해요</span>}
              {cuts.some(Boolean) && total > 1 && <span className="absolute inset-x-0 bottom-8">{thumbs(total > 4 ? 46 : 58)}</span>}
            </>
          }
        >
          <CameraView camera={camera} aspect={aspect} beauty={beauty} filter={filter} className="rounded-none" onFaces={(n) => setModelMissing(n === -1)}>
            {fresh && (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={fresh} src={fresh} alt="" className="develop absolute inset-0 size-full object-cover" />
            )}
            {!to && <FrontOverlay id={front.front} color={front.frontColor} aspect={aspect} />}
            {count !== null && <BoothCount n={count} />}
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
      {done && !print && !to && busy === null && (
        <Button className="mt-4" onClick={decorate}>
          꾸미러 가기
        </Button>
      )}

      <Sheet open={all !== null} onClose={() => setAll(null)}>
        {to ? (
          <h2 className="mb-3 text-[19px] font-bold">카메라</h2>
        ) : (
          <div role="tablist" aria-label="고를 것" className="mb-3 flex gap-1.5">
            {([...Object.entries(PARTS), ["booth", "카메라"]] as [Part | "booth", string][]).map(([id, label]) => (
              <button key={id} role="tab" aria-selected={all === id} onClick={() => (setAll(id), id !== "booth" && setPart(id))} className={cx("key h-11 flex-1 text-[14px] font-semibold", all === id && "grad-primary key-down")}>
                {label}
              </button>
            ))}
          </div>
        )}
        <div className={cx("-mx-1 overflow-y-auto px-1 pb-2", to ? "" : "h-[46dvh]")}>
          {all === "front" && <FrontPicker value={front} aspect={aspect} onChange={(l) => setFront({ ...pick, ...l })} />}
          {all === "paper" && <PatternPicker value={frame} onChange={setFrame} />}
          {all === "booth" && <SkinPicker />}
        </div>
        <Button className="mt-3 mb-2" onClick={() => setAll(null)}>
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
