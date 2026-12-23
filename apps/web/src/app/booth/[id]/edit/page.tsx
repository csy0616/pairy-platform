"use client";

// 프리쿠라 꾸미기: 뒤 배경 -> 사람 -> 앞 프레임 -> 네온 손글씨 · 낙서 · 스티커 순서로 쌓음. 완성하면 내 앨범과 같이 찍은 친구 앨범에 저장

import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { kstDate } from "@/lib/date";
import { errorMessage } from "@/lib/errors";
import { n } from "@/lib/format";
import { useHistory } from "@/lib/history";
import { useLoad } from "@/lib/hooks";
import { canvasBlob } from "@/lib/image";
import { composeStrip, type Stamps } from "@/lib/booth/compose";
import { EMPTY_DECO, actOn, newId, type Deco, type DecoItem } from "@/lib/booth/deco";
import { DOODLE_ON_FACE, isFaceDoodle, type FaceDoodle } from "@/lib/booth/doodles";
import { facesInCell, findFaces, type Face } from "@/lib/booth/faces";
import { clearDraft, loadDraft, type BoothDraft } from "@/lib/booth/draft";
import { PRESETS, onFace, presetDeco, type PresetId } from "@/lib/booth/presets";
import { renderCuts } from "@/lib/booth/scene";
import type { ToneId } from "@/lib/booth/tone";
import { LAYOUTS, stripLayout } from "@/lib/booth/layout";
import { Empty, Loading, Spinner, Toggle, TopBar, useToast, Button } from "@/components/ui";
import { DecoBoard, DecoBody, decoLabel } from "@/components/booth/DecoBoard";
import { DEFAULT_PEN, DecoTools, type PenState } from "@/components/booth/DecoTools";
import { CutStrip, Machine } from "@/components/booth/Machine";
import { PatternPicker } from "@/components/booth/PatternPicker";
import { FilterPanel } from "@/components/booth/FilterPanel";
import { FrontPicker, ScenePanel, type Look } from "@/components/booth/FramePanel";

/** 찍을 때 켜 둔 필터를 입혀서 시작 */
const openDraft = async (id: string) => {
  const draft = await loadDraft(id);
  if (!draft) return null;
  const { cuts } = await renderCuts(draft.cuts, { scene: null, tone: draft.tone }).catch(() => ({ cuts: draft.cuts }));
  return { draft, first: cuts };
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

type Snap = Look & { deco: Deco; cuts: Blob[]; tone: ToneId };

function Edit({ draft, first }: { draft: BoothDraft; first: Blob[] }) {
  const router = useRouter();
  const toast = useToast();
  const [snap, setSnap] = useState<Snap>({ deco: EMPTY_DECO, cuts: first, tone: draft.tone ?? "none", scene: null, front: draft.front ?? "none", frontColor: draft.frontColor ?? "white", frame: draft.frame });
  const [preset, setPreset] = useState<{ id: PresetId; round: number } | null>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [tool, setTool] = useState("front");
  const [pen, setPen] = useState(DEFAULT_PEN);
  const [selected, setSelected] = useState<string | null>(null);
  const [on, setOn] = useState({ name: false, date: true, steps: true, meet: draft.meetCount !== null && draft.meetCount > 0 });
  const [bg, setBg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const layout = stripLayout(draft.layout);
  const { deco, cuts, frame, front, frontColor } = snap;

  const strip = useMemo(() => {
    const stamps: Stamps = {
      date: on.date ? kstDate(new Date(draft.takenAt)).replaceAll("-", ".") : null,
      steps: on.steps ? `${n(draft.steps)} STEPS` : null,
      meet: on.meet && draft.meetCount ? `${draft.meetCount}번째 맞대기` : null,
    };
    const title = on.name ? [draft.myName, ...draft.people.map((p) => p.nickname)].join(" & ") : null;
    return { cuts, layout: draft.layout, frame, front, frontColor, title, stamps };
  }, [draft, cuts, frame, front, frontColor, on]);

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
  });
  /** 되돌릴 수 있게 바꾸기 (끌어서 옮기는 건 빼고) */
  const change = (next: Partial<Snap>) => {
    history.push();
    setSnap({ ...snap, ...next });
  };

  /** 배경 · 필터: 컷을 다시 만들어야 하는 것 */
  const remake = async (next: Partial<Pick<Snap, "scene" | "tone">>) => {
    const want = { scene: snap.scene, tone: snap.tone, ...next };
    setBusy(true);
    try {
      const r = await renderCuts(draft.cuts, want);
      if (next.scene && !r.found) return toast("사진에서 사람을 찾지 못했어요");
      change({ ...want, cuts: r.cuts });
    } catch {
      toast("바꾸지 못했어요. 인터넷 연결을 확인해 주세요");
    } finally {
      setBusy(false);
    }
  };

  const facesOf = () => Promise.all(draft.cuts.map(async (c, i) => facesInCell(await findFaces(c), layout.cells[i].w / layout.cells[i].h)));

  /** 꾸밈 세트. withDeco 면 낙서 · 스티커까지, 아니면 내가 그린 것은 그대로 */
  const applyPreset = async (id: PresetId, withDeco: boolean) => {
    const round = preset?.id === id ? preset.round + 1 : 0; // 한 번 더 누르면 다른 배치
    const p = PRESETS[id];
    setBusy(true);
    try {
      // 얼굴이나 사람을 못 찾아도 (인터넷 끊김 등) 나머지 꾸미기는 되게
      const faces = withDeco ? await facesOf().catch(() => []) : [];
      const s = await renderCuts(draft.cuts, { scene: p.scene, tone: snap.tone }).catch(() => null);
      if (!s) toast("배경은 못 바꿨어요. 인터넷 연결을 확인해 주세요");
      setPreset({ id, round });
      change({
        ...(withDeco && { deco: presetDeco(id, draft.layout, faces, round) }),
        ...(s && { scene: s.found ? p.scene : null, cuts: s.cuts }),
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
      zoom === null || zoom === i ? list.map((f) => ({ id: newId(), kind: "doodle" as const, doodle, color: p.color, ink: p.ink, ...onFace(doodle, f, draft.layout, i) })) : [],
    );
    if (!items.length) {
      const c = layout.cells[zoom ?? 0];
      items.push({ id: newId(), kind: "doodle", doodle, color: p.color, ink: p.ink, x: (c.x + c.w / 2) / layout.width, y: (c.y + c.h * 0.2) / layout.height, size: (c.w * 0.5) / layout.width, rotation: 0 });
      toast("얼굴을 못 찾아서 위쪽에 놓았어요. 끌어서 맞춰 주세요");
    }
    // 고양이 귀를 토끼 귀로 바꿀 때처럼, 같은 얼굴에 이미 있던 것은 빼고 붙임
    const same = (a: DecoItem, b: DecoItem) => a.kind === "doodle" && isFaceDoodle(a.doodle) && DOODLE_ON_FACE[a.doodle].at === DOODLE_ON_FACE[doodle].at && Math.hypot(a.x - b.x, a.y - b.y) < b.size;
    change({ deco: { ...deco, items: [...deco.items.filter((a) => !items.some((b) => same(a, b))), ...items] } });
    setSelected(items.length === 1 ? items[0].id : null);
  };

  const save = async () => {
    setSaving(true);
    try {
      const c = await composeStrip({ ...strip, deco });
      const original = await composeStrip({ ...strip, front: "none", cuts: draft.originals.length ? draft.originals : draft.cuts });
      const photo = await api.savePhoto({
        blob: await canvasBlob(c, "image/jpeg", 0.92),
        original: await canvasBlob(original, "image/jpeg", 0.88),
        kind: "booth",
        width: c.width,
        height: c.height,
        peopleIds: draft.people.map((p) => p.user_id),
      });
      await clearDraft();
      router.replace(`/photo/${photo.id}?new=1`);
    } catch (e) {
      toast(errorMessage(e));
      setSaving(false);
    }
  };

  // 컷 하나를 확대해서 꾸미기: 판을 키우고 그 컷만 보이게 자름
  const cell = zoom === null ? null : layout.cells[zoom];
  const view = cell ?? { x: 0, y: 0, w: layout.width, h: layout.height };

  return (
    <Machine
      back="/booth"
      title="꾸미기"
      ready={!!bg && !busy}
      saving={saving}
      onDone={save}
      aspect={view.w / view.h}
      stage={
        <>
          <div className="absolute" style={{ width: `${(layout.width / view.w) * 100}%`, left: `${(-view.x / view.w) * 100}%`, top: `${(-view.y / view.h) * 100}%` }}>
            <DecoBoard
              items={deco.items}
              strokes={deco.strokes}
              aspect={layout.width / layout.height}
              selected={selected}
              onSelect={setSelected}
              onMove={(id, p) => setSnap((s) => ({ ...s, deco: { ...s.deco, items: s.deco.items.map((i) => (i.id === id ? { ...i, ...p } : i)) } }))}
              onRemove={(id) => change({ deco: { ...deco, items: deco.items.filter((i) => i.id !== id) } })}
              render={(i) => <DecoBody item={i} />}
              label={decoLabel}
              pen={tool === "pen" ? { ...pen, onStroke: (s) => change({ deco: { ...deco, strokes: [...deco.strokes, s] } }) } : null}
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
          {busy && (
            <div role="status" className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#1f1a22]/45 text-[14px] font-bold text-[#fff]">
              <Spinner light />
              꾸미는 중이에요
            </div>
          )}
        </>
      }
      hint={tool === "pen" ? "사진 위에 손가락으로 바로 그려요" : "끌어서 옮기고, 두 손가락으로 돌리고 키워요"}
      history={busy ? { undo: null, redo: null } : history}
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
      strip={layout.cells.length > 1 && <CutStrip cuts={cuts} aspect={LAYOUTS[draft.layout].aspect} value={zoom} onChange={setZoom} />}
    >
      <DecoTools
        focus={{ x: view.x / layout.width, y: view.y / layout.height, w: view.w / layout.width, h: view.h / layout.height }}
        onFaceDoodle={faceDoodle}
        deco={deco}
        setDeco={(d) => change({ deco: d })}
        tool={tool}
        setTool={setTool}
        pen={pen}
        setPen={setPen}
        onAdded={setSelected}
        lead={[
          { id: "filter", label: "필터", body: <FilterPanel cut={draft.cuts[0]} tone={snap.tone} preset={preset?.id ?? null} busy={busy} onTone={(tone) => remake({ tone })} onPreset={applyPreset} /> },
          { id: "front", label: "프레임", body: <FrontPicker value={snap} aspect={LAYOUTS[draft.layout].aspect} onChange={change} /> },
          { id: "paper", label: "종이", body: <PatternPicker value={frame} onChange={(f) => change({ frame: f })} /> },
        ]}
        extra={[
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
