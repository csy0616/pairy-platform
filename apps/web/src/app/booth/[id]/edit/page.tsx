"use client";

// 프리쿠라 꾸미기: 뒤 배경 -> 사람 -> 앞 프레임 -> 네온 손글씨 · 낙서 · 스티커 순서로 쌓음. 완성하면 내 앨범과 같이 찍은 친구 앨범에 저장
//   컷을 꾹 누르면 그 컷에 들어가서 꾸밈 (붙인 것이 컷 밖으로 안 나감). 꾸민 것은 저절로 저장되고, 완성한 뒤 돌아와도 그대로 이어서 바꿀 수 있음

import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { kstDate } from "@/lib/date";
import { errorMessage, toApiError } from "@/lib/errors";
import { downloadBlob } from "@/lib/share";
import { n } from "@/lib/format";
import { useHistory } from "@/lib/history";
import { useLoad } from "@/lib/hooks";
import { canvasBlob } from "@/lib/image";
import { vibrate } from "@/lib/device";
import { reducedMotion } from "@/lib/sfx";
import { composeStrip, frontOf, type CutFront, type CutFronts, type Stamps } from "@/lib/booth/compose";
import { EMPTY_DECO, actOn, newId, type Deco, type DecoItem } from "@/lib/booth/deco";
import { sayDeco } from "@/lib/booth/deco-say";
import { DOODLE_ON_FACE, isFaceDoodle, type FaceDoodle } from "@/lib/booth/doodles";
import { facesInCell, findFaces, mirrorFaces, type Face } from "@/lib/booth/faces";
import { freeDrafts, loadDraft, saveWork, type BoothDraft, type BoothWork, type StampOn } from "@/lib/booth/draft";
import { PRESETS, onFace, presetDeco, type PresetId } from "@/lib/booth/presets";
import { renderCuts } from "@/lib/booth/scene";
import { TONES, type ToneId } from "@/lib/booth/tone";
import { LAYOUTS, stripLayout } from "@/lib/booth/layout";
import { IconClose } from "@/components/icons";
import { Empty, Loading, Spinner, Toggle, TopBar, cx, useToast, Button, goBack } from "@/components/ui";
import { DecoBoard, DecoBody, decoLabel } from "@/components/booth/DecoBoard";
import { DEFAULT_PEN, DecoTools, type PenState } from "@/components/booth/DecoTools";
import { CutStrip, Machine } from "@/components/booth/Machine";
import { FlipPanel } from "@/components/booth/FlipPanel";
import { useHold } from "@/components/booth/useHold";
import { PatternPicker } from "@/components/booth/PatternPicker";
import { FilterPanel } from "@/components/booth/FilterPanel";
import { FrontPicker, ScenePanel, type Look } from "@/components/booth/FramePanel";

/** 꾸미던 그대로 열기. 처음이면 찍을 때 켜 둔 필터를 입혀서 */
const openDraft = async (id: string) => {
  const found = await loadDraft(id);
  if (!found) return null;
  const { draft, work } = found;
  const look = { scene: work.scene, tone: work.tone, flips: work.flips };
  const { cuts } = await renderCuts(draft.cuts, look)
    .catch(() => renderCuts(draft.cuts, { ...look, scene: null })) // 인터넷이 끊겨 사람을 못 오리면 배경만 빼고
    .catch(() => ({ cuts: draft.cuts }));
  return { draft, work, first: cuts };
};

const TIP = "pairy-hold-tip";
/** 꾹 누르기를 한 번도 안 써 봤으면 알려 줌 */
const needTip = () => {
  try {
    return !localStorage.getItem(TIP);
  } catch {
    return false;
  }
};
const tipDone = () => {
  try {
    localStorage.setItem(TIP, "1");
  } catch {
    /* 무시 */
  }
};

function EditLoader() {
  const { id } = useParams<{ id: string }>();
  const { data, loading } = useLoad(() => openDraft(id), [id]);
  if (loading) return <Loading />;
  if (!data)
    return (
      <main className="px-5">
        <TopBar back="/booth" title="꾸미기" className="-mx-5" />
        <Empty title="꾸밀 사진이 없어요" desc="이미 저장했거나 다른 기기에서 찍은 사진이에요" action={<Button size="md" href="/booth">새로 찍기</Button>} />
      </main>
    );
  return <Edit {...data} />;
}

type Snap = Look & { fronts: CutFronts; deco: Deco; cuts: Blob[]; tone: ToneId; flips: boolean[]; on: StampOn };
const say = (a: Snap, b: Snap) => {
  const looks = [
    a.scene !== b.scene && "배경",
    (a.front !== b.front || a.frontColor !== b.frontColor || a.fronts !== b.fronts) && "프레임",
    a.frame !== b.frame && "종이",
  ].filter(Boolean);
  if (looks.length > 1) return "템플릿";
  if (looks.length) return `${looks[0]} 바꾸기`;
  if (a.tone !== b.tone) return b.tone === "none" ? "필터 빼기" : `필터 ${TONES[b.tone].label}`;
  if (a.flips !== b.flips) return "사진 좌우 반전";
  if (a.on !== b.on) return "스탬프 바꾸기";
  return sayDeco(a.deco, b.deco) ?? "꾸미기";
};

function Edit({ draft, work, first }: { draft: BoothDraft; work: BoothWork; first: Blob[] }) {
  const router = useRouter();
  const toast = useToast();
  const [snap, setSnap] = useState<Snap>(() => ({ fronts: work.fronts, deco: work.deco, cuts: first, tone: work.tone, scene: work.scene, front: work.front, frontColor: work.frontColor, frame: work.frame, flips: work.flips, on: work.on }));
  const [preset, setPreset] = useState<{ id: PresetId; round: number } | null>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [which, setWhich] = useState<number | null>(null); // 프레임을 바꿀 컷. null 이면 모두
  const [tool, setTool] = useState("front");
  const [pen, setPen] = useState(DEFAULT_PEN);
  const [selected, setSelected] = useState<string | null>(null);
  const [photoId, setPhotoId] = useState(work.photoId); // 이미 앨범에 넣은 사진
  const [bg, setBg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const layout = stripLayout(draft.layout);
  const { deco, cuts, frame, front, frontColor, fronts, scene, tone, flips, on } = snap;
  const board = useRef<HTMLDivElement>(null);

  // 바꿀 때마다 잠깐 뒤에 저장. 새로고침하거나 완성한 뒤 돌아와도 그대로
  useEffect(() => {
    const t = setTimeout(() => saveWork(draft.id, { deco, fronts, front, frontColor, frame, scene, tone, flips, on, photoId }), 350);
    return () => clearTimeout(t);
  }, [draft.id, deco, fronts, front, frontColor, frame, scene, tone, flips, on, photoId]);

  const many = layout.cells.length > 1;
  useEffect(() => {
    if (!many || !needTip()) return;
    const t = setTimeout(() => toast("컷을 꾹 누르면 그 컷만 크게 꾸밀 수 있어요"), 900);
    return () => clearTimeout(t);
  }, [many, toast]);
  /** 컷에 들어가기 (null 이면 전체 보기) */
  const enter = (i: number | null) => {
    if (i === zoom) return;
    setZoom(i);
    setWhich(i);
    setSelected(null);
    if (!reducedMotion()) board.current?.animate([{ scale: i === null ? 1.18 : 0.82, opacity: 0.35 }, { scale: 1, opacity: 1 }], { duration: 260, easing: "cubic-bezier(0.2,0.8,0.25,1)" });
  };
  const cellAt = (at: { x: number; y: number }) => layout.cells.findIndex((c) => at.x * layout.width >= c.x && at.x * layout.width <= c.x + c.w && at.y * layout.height >= c.y && at.y * layout.height <= c.y + c.h);
  const hold = useHold(many && zoom === null && !busy, (at) => {
    const i = cellAt(at);
    if (i < 0) return;
    vibrate(18);
    tipDone();
    enter(i);
  });
  const held = hold.pressing ? cellAt(hold.pressing) : -1;

  const strip = useMemo(() => {
    const stamps: Stamps = {
      date: on.date ? kstDate(new Date(draft.takenAt)).replaceAll("-", ".") : null,
      steps: on.steps ? `${n(draft.steps)} STEPS` : null,
      meet: on.meet && draft.meetCount ? `${draft.meetCount}번째 맞대기` : null,
    };
    const title = on.name ? [draft.myName, ...draft.people.map((p) => p.nickname)].join(" & ") : null;
    return { cuts, layout: draft.layout, frame, front, frontColor, fronts, title, stamps };
  }, [draft, cuts, frame, front, frontColor, fronts, on]);

  useEffect(() => {
    let alive = true;
    composeStrip(strip)
      .then((c) => alive && setBg(c.toDataURL("image/jpeg", 0.88)))
      .catch(() => alive && toast("사진을 불러오지 못했어요"));
    return () => {
      alive = false;
    };
  }, [strip, toast]);

  const history = useHistory(snap, (t) => {
    setSnap(t);
    setSelected(null);
  }, say);
  const setOn = (next: StampOn) => change({ on: next });
  /** 되돌릴 수 있게 바꾸기 */
  const change = (next: Partial<Snap>) => {
    history.push();
    setSnap({ ...snap, ...next });
  };

  /** 모두에 씌우면 컷마다 고른 것은 지움. 한 컷만 고르면 나머지는 그대로 */
  const reframe = (l: Partial<CutFront>) => {
    if (which === null) return change({ ...l, fronts: [] });
    change({ fronts: layout.cells.map((_, i) => (i === which ? { ...frontOf(snap, i), ...l } : (fronts[i] ?? null))) });
  };

  /** 배경 · 필터: 컷을 다시 만들어야 하는 것 */
  const remake = async (next: Partial<Pick<Snap, "scene" | "tone" | "flips">>, also: Partial<Snap> = {}) => {
    const want = { scene, tone, flips, ...next };
    setBusy(true);
    try {
      const r = await renderCuts(draft.cuts, want);
      if (next.scene && !r.found) return toast("사진에서 사람을 찾지 못했어요");
      change({ ...want, ...also, cuts: r.cuts });
    } catch {
      toast("바꾸지 못했어요. 인터넷 연결을 확인해 주세요");
    } finally {
      setBusy(false);
    }
  };

  /** 사진 좌우 반전. 얼굴에 맞춰 붙인 고양이 귀 같은 것은 얼굴을 따라감 */
  const flip = (next: boolean[]) => {
    const items = deco.items.map((it) => {
      if (it.kind !== "doodle" || !isFaceDoodle(it.doodle)) return it;
      const i = it.cut ?? cellAt(it);
      if (i < 0 || !!next[i] === !!flips[i]) return it;
      const c = layout.cells[i];
      return { ...it, x: (2 * c.x + c.w) / layout.width - it.x, rotation: -it.rotation, flip: !it.flip };
    });
    return remake({ flips: next }, { deco: { ...deco, items } });
  };

  const facesOf = () =>
    Promise.all(
      draft.cuts.map(async (c, i) => {
        const f = await findFaces(c);
        return facesInCell(flips[i] ? mirrorFaces(f) : f, layout.cells[i].w / layout.cells[i].h);
      }),
    );

  /** 템플릿. withDeco 면 낙서 · 스티커까지, 아니면 내가 그린 것은 그대로 */
  const applyPreset = async (id: PresetId, withDeco: boolean) => {
    const round = preset?.id === id ? preset.round + 1 : 0; // 한 번 더 누르면 다른 배치
    const p = PRESETS[id];
    setBusy(true);
    try {
      // 얼굴이나 사람을 못 찾아도 (인터넷 끊김 등) 나머지 꾸미기는 되게
      const faces = withDeco ? await facesOf().catch(() => []) : [];
      const s = await renderCuts(draft.cuts, { scene: p.scene, tone, flips }).catch(() => null);
      if (!s) toast("배경은 못 바꿨어요. 인터넷 연결을 확인해 주세요");
      setPreset({ id, round });
      change({
        ...(withDeco && { deco: presetDeco(id, draft.layout, faces, round) }),
        ...(s && { scene: s.found ? p.scene : null, cuts: s.cuts }),
        fronts: [],
        front: p.front,
        frontColor: p.frontColor,
        frame: p.frame,
      });
      setSelected(null);
    } finally {
      setBusy(false);
    }
  };

  /** 고양이 귀 · 왕관 등을 지금 보이는 컷의 얼굴마다 */
  const faceDoodle = async (doodle: FaceDoodle, p: PenState) => {
    setBusy(true);
    const faces = await facesOf().catch(() => [] as Face[][]);
    setBusy(false);
    const items: DecoItem[] = faces.flatMap((list, i) =>
      zoom === null || zoom === i ? list.map((f) => ({ id: newId(), kind: "doodle" as const, doodle, color: p.color, ink: p.ink, ...(zoom !== null && { cut: i }), ...onFace(doodle, f, draft.layout, i) })) : [],
    );
    if (!items.length) {
      const c = layout.cells[zoom ?? 0];
      items.push({ id: newId(), kind: "doodle", doodle, color: p.color, ink: p.ink, x: (c.x + c.w / 2) / layout.width, y: (c.y + c.h * 0.2) / layout.height, size: (c.w * 0.5) / layout.width, rotation: 0, ...(zoom !== null && { cut: zoom }) });
      toast("얼굴을 못 찾아서 위쪽에 놓았어요. 끌어서 맞춰 주세요");
    }
    // 고양이 귀를 토끼 귀로 바꿀 때처럼, 같은 얼굴에 이미 있던 것은 빼고 붙임
    const same = (a: DecoItem, b: DecoItem) => a.kind === "doodle" && isFaceDoodle(a.doodle) && DOODLE_ON_FACE[a.doodle].at === DOODLE_ON_FACE[doodle].at && Math.hypot(a.x - b.x, a.y - b.y) < b.size;
    change({ deco: { ...deco, items: [...deco.items.filter((a) => !items.some((b) => same(a, b))), ...items] } });
    setSelected(items.length === 1 ? items[0].id : null);
  };

  const save = async () => {
    setSaving(true);
    let made: Blob | null = null;
    try {
      const c = await composeStrip({ ...strip, deco });
      made = await canvasBlob(c, "image/jpeg", 0.92);
      const original = await composeStrip({ ...strip, front: "none", fronts: [], cuts: draft.originals.length ? draft.originals : draft.cuts });
      const files = { blob: made, original: await canvasBlob(original, "image/jpeg", 0.88) };
      const add = async () => (await api.savePhoto({ ...files, kind: "booth", width: c.width, height: c.height, peopleIds: draft.people.map((p) => p.user_id) })).id;
      const put = async () => {
        if (!photoId) return add();
        try {
          await api.replacePhoto(photoId, files); // 이어서 꾸민 것: 같은 사진을 바꿈
          return photoId;
        } catch (e) {
          if (toApiError(e).code !== "PHOTO_NOT_FOUND") throw e;
          return add(); // 그사이 앨범에서 지웠으면 새로
        }
      };
      const id = await put().catch(async (e) => {
        // 자리가 모자라면 예전에 꾸미던 것을 비우고 한 번 더
        if (toApiError(e).code !== "STORAGE_FULL" || !(await freeDrafts(draft.id))) throw e;
        return put();
      });
      await saveWork(draft.id, { deco, fronts, front, frontColor, frame, scene, tone, flips, on, photoId: id });
      setPhotoId(id);
      setSelected(null);
      setSaving(false);
      router.push(`/photo/${id}?new=1`); // 뒤로 가면 꾸민 그대로 이 화면으로
    } catch (e) {
      if (made && toApiError(e).code === "STORAGE_FULL") {
        // 앨범에 넣을 자리가 없어도 만든 사진은 잃지 않게
        downloadBlob(made, `pairy-${Date.now()}.jpg`);
        toast("남은 공간이 부족해 앨범에는 못 넣고, 사진 파일로 내려받았어요");
      } else toast(errorMessage(e));
      setSaving(false);
    }
  };

  // 컷 하나를 확대해서 꾸미기: 판을 키우고 그 컷만 보이게 자름
  const cell = zoom === null ? null : layout.cells[zoom];
  const view = cell ?? { x: 0, y: 0, w: layout.width, h: layout.height };

  return (
    <Machine
      back={() => goBack(router, "/booth")}
      inner={zoom !== null ? () => enter(null) : selected ? () => setSelected(null) : null}
      exit={photoId ? "꾸미기 나가기" : "찍은 사진으로 돌아가기"}
      title="꾸미기"
      ready={!!bg && !busy}
      saving={saving}
      onDone={save}
      aspect={view.w / view.h}
      stage={
        <div className="absolute inset-0 touch-none select-none [-webkit-touch-callout:none]" {...hold.bind}>
          <div ref={board} className="absolute" style={{ width: `${(layout.width / view.w) * 100}%`, left: `${(-view.x / view.w) * 100}%`, top: `${(-view.y / view.h) * 100}%` }}>
            <DecoBoard
              items={deco.items}
              strokes={deco.strokes}
              aspect={layout.width / layout.height}
              selected={selected}
              onSelect={setSelected}
              onMove={(id, p) => {
                history.push(`move ${id}`);
                setSnap((s) => ({ ...s, deco: { ...s.deco, items: s.deco.items.map((i) => (i.id === id ? { ...i, ...p } : i)) } }));
              }}
              onRemove={(id) => change({ deco: { ...deco, items: deco.items.filter((i) => i.id !== id) } })}
              render={(i) => <DecoBody item={i} />}
              label={decoLabel}
              within={(cut) => {
                const c = cut === undefined ? null : layout.cells[cut];
                return c && { x: c.x / layout.width, y: c.y / layout.height, w: c.w / layout.width, h: c.h / layout.height };
              }}
              pen={tool === "pen" ? { ...pen, onStroke: (s) => change({ deco: { ...deco, strokes: [...deco.strokes, zoom === null ? s : { ...s, cut: zoom }] } }) } : null}
              background={
                bg ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={bg} alt="찍은 스티커사진" draggable={false} className="absolute inset-0 size-full" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-ink/5">
                    <Spinner />
                  </div>
                )
              }
            />
          </div>
          {tool === "front" && which !== null && zoom === null && (
            <i aria-hidden className="pointer-events-none absolute z-10 outline-[3px] outline-(--t-accent)" style={{ left: `${(layout.cells[which].x / layout.width) * 100}%`, top: `${(layout.cells[which].y / layout.height) * 100}%`, width: `${(layout.cells[which].w / layout.width) * 100}%`, height: `${(layout.cells[which].h / layout.height) * 100}%` }} />
          )}
          {held >= 0 && (
            <i aria-hidden className="cut-hold pointer-events-none absolute z-10" style={{ left: `${(layout.cells[held].x / layout.width) * 100}%`, top: `${(layout.cells[held].y / layout.height) * 100}%`, width: `${(layout.cells[held].w / layout.width) * 100}%`, height: `${(layout.cells[held].h / layout.height) * 100}%` }} />
          )}
          {zoom !== null && (
            <button onClick={() => enter(null)} className="absolute top-2 left-2 z-20 flex h-11 items-center gap-1.5 bg-[#1f1a22]/65 px-3.5 text-[13px] font-semibold text-[#fff]">
              <IconClose size={13} /> {zoom + 1}번 컷
            </button>
          )}
          {busy && (
            <div role="status" className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#1f1a22]/45 text-[14px] font-bold text-[#fff]">
              <Spinner light />
              꾸미는 중이에요
            </div>
          )}
        </div>
      }
      hint={tool === "pen" ? "사진 위에 손가락으로 바로 그려요" : "끌어서 옮기고, 두 손가락으로 돌리고 키워요"}
      history={busy ? { ...history, undo: null, redo: null } : history}
      picked={
        selected && deco.items.some((i) => i.id === selected) && !busy
          ? (act) => {
              const r = actOn(deco.items, selected, act);
              change({ deco: { ...deco, items: r.items } });
              setSelected(r.selected);
            }
          : null
      }
      clear={
        (deco.items.length || deco.strokes.length) && !busy
          ? () => {
              change({ deco: EMPTY_DECO });
              setSelected(null);
              toast("모두 지웠어요. 되돌리기로 돌아올 수 있어요");
            }
          : null
      }
      strip={layout.cells.length > 1 && <CutStrip cuts={cuts} aspect={LAYOUTS[draft.layout].aspect} value={zoom} onChange={enter} />}
    >
      <DecoTools
        focus={{ x: view.x / layout.width, y: view.y / layout.height, w: view.w / layout.width, h: view.h / layout.height }}
        onFaceDoodle={faceDoodle}
        deco={deco}
        setDeco={(d) => {
          // 컷 안에서 새로 붙인 것은 그 컷에만
          const had = new Set(deco.items.map((i) => i.id));
          change({ deco: zoom === null ? d : { ...d, items: d.items.map((i) => (had.has(i.id) ? i : { ...i, cut: zoom })) } });
        }}
        tool={tool}
        setTool={setTool}
        pen={pen}
        setPen={setPen}
        onAdded={setSelected}
        lead={[
          { id: "filter", label: "필터", body: <FilterPanel cut={draft.cuts[0]} tone={snap.tone} preset={preset?.id ?? null} busy={busy} onTone={(tone) => remake({ tone })} onPreset={applyPreset} /> },
          { id: "front", label: "프레임", body: (
              <>
                {layout.cells.length > 1 && (
                  <div role="radiogroup" aria-label="프레임을 바꿀 컷" className="mb-1 flex gap-1">
                    {[null, ...layout.cells.keys()].map((i) => (
                      <button key={i ?? "all"} role="radio" aria-checked={which === i} aria-label={i === null ? "모든 컷" : `${i + 1}번 컷만`} onClick={() => (zoom !== null ? enter(i) : setWhich(i))} className={cx("key-sm h-10 min-w-0 flex-1 px-0 text-[13px] font-semibold", which === i ? "grad-primary key-down" : "key")}>
                        {i === null ? "모두" : i + 1}
                      </button>
                    ))}
                  </div>
                )}
                <FrontPicker key={which ?? "all"} value={which === null ? snap : frontOf(snap, which)} aspect={LAYOUTS[draft.layout].aspect} onChange={reframe} />
              </>
            ),
          },
          { id: "paper", label: "종이", body: <PatternPicker value={frame} onChange={(f) => change({ frame: f })} /> },
        ]}
        extra={[
          { id: "flip", label: "반전", body: <FlipPanel cuts={cuts} aspect={LAYOUTS[draft.layout].aspect} flips={flips} busy={busy} onChange={flip} /> },
          { id: "scene", label: "배경", body: <ScenePanel value={snap.scene} busy={busy} onChange={(scene) => remake({ scene })} /> },
          {
            id: "stamp",
            label: "스탬프",
            body: (
              <div className="divide-y divide-ink/5">
                <StampRow label="이름" checked={on.name} onChange={(name) => setOn({ ...on, name })} />
                <StampRow label="날짜" checked={on.date} onChange={(date) => setOn({ ...on, date })} />
                <StampRow label={`오늘 걸음 (${n(draft.steps)})`} checked={on.steps} onChange={(steps) => setOn({ ...on, steps })} />
                {!!draft.meetCount && <StampRow label={`${draft.meetCount}번째 맞대기`} checked={on.meet} onChange={(meet) => setOn({ ...on, meet })} />}
              </div>
            ),
          },
        ]}
      />
    </Machine>
  );
}

function StampRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-2.5 text-[15px] font-bold">
      {label}
      <Toggle label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <EditLoader />
    </Suspense>
  );
}
