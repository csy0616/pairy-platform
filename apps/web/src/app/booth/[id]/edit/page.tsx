"use client";

// 네컷 꾸미기: 스티커 · 펜 · 글자 · 스탬프 · 프레임 -> 완성하면 내 앨범과 같이 찍은 친구 앨범에 저장

import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { kstDate } from "@/lib/date";
import { errorMessage } from "@/lib/errors";
import { n } from "@/lib/format";
import { useLoad } from "@/lib/hooks";
import { canvasBlob } from "@/lib/image";
import { composeStrip, type Stamps } from "@/lib/booth/compose";
import { EMPTY_DECO, type Deco } from "@/lib/booth/deco";
import { clearDraft, loadDraft, type BoothDraft } from "@/lib/booth/draft";
import { stripLayout } from "@/lib/booth/layout";
import { PATTERN_IDS } from "@/lib/booth/patterns";
import { Empty, Loading, Spinner, Toggle, TopBar, useToast, Button } from "@/components/ui";
import { DecoBoard, DecoBody, decoLabel } from "@/components/booth/DecoBoard";
import { DEFAULT_PEN, DecoTools } from "@/components/booth/DecoTools";
import { PatternPicker } from "@/components/booth/PatternPicker";

function EditLoader() {
  const { id } = useParams<{ id: string }>();
  const { data, loading } = useLoad(() => loadDraft(id), [id]);
  if (loading) return <Loading />;
  if (!data)
    return (
      <main className="px-5">
        <TopBar back="/booth" title="꾸미기" className="-mx-5" />
        <Empty title="꾸밀 사진이 없어요" desc="이미 저장했거나 다른 기기에서 찍은 사진이에요" action={<Button size="md" href="/booth">새로 찍기</Button>} />
      </main>
    );
  return <Edit draft={data} />;
}

function Edit({ draft }: { draft: BoothDraft }) {
  const router = useRouter();
  const toast = useToast();
  const [deco, setDeco] = useState<Deco>(EMPTY_DECO);
  const [frame, setFrame] = useState(draft.frame);
  const [tool, setTool] = useState("sticker");
  const [pen, setPen] = useState(DEFAULT_PEN);
  const [selected, setSelected] = useState<string | null>(null);
  const [on, setOn] = useState({ date: true, steps: true, meet: draft.meetCount !== null && draft.meetCount > 0 });
  const [bg, setBg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const layout = stripLayout(draft.layout);

  const strip = useMemo(() => {
    const stamps: Stamps = {
      date: on.date ? kstDate(new Date(draft.takenAt)).replaceAll("-", ".") : null,
      steps: on.steps ? `${n(draft.steps)} STEPS` : null,
      meet: on.meet && draft.meetCount ? `${draft.meetCount}번째 맞대기` : null,
    };
    const title = [draft.myName, ...draft.people.map((p) => p.nickname)].join(" & ");
    return { cuts: draft.cuts, layout: draft.layout, frame, title, stamps };
  }, [draft, frame, on]);

  useEffect(() => {
    let alive = true;
    composeStrip(strip)
      .then((c) => alive && setBg(c.toDataURL("image/jpeg", 0.85)))
      .catch(() => alive && toast("사진을 불러오지 못했어요"));
    return () => {
      alive = false;
    };
  }, [strip, toast]);

  const save = async () => {
    setSaving(true);
    try {
      const c = await composeStrip({ ...strip, deco });
      const original = draft.originals.length ? await composeStrip({ ...strip, cuts: draft.originals }) : await composeStrip(strip);
      const photo = await api.savePhoto({
        blob: await canvasBlob(c, "image/jpeg", 0.9),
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

  return (
    <main className="px-5 pb-8">
      <TopBar
        back="/booth"
        title="꾸미기"
        className="-mx-5"
        right={
          <button onClick={save} disabled={saving || !bg} className="grad-primary flex h-10 min-w-16 items-center justify-center rounded-full px-4 text-[14px] font-bold disabled:opacity-50">
            {saving ? <Spinner light /> : "완성"}
          </button>
        }
      />
      <div className="mx-auto" style={{ width: `min(100%, calc(50dvh * ${layout.width / layout.height}))` }}>
        <DecoBoard
          items={deco.items}
          strokes={deco.strokes}
          aspect={layout.width / layout.height}
          selected={selected}
          onSelect={setSelected}
          onMove={(id, p) => setDeco((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }))}
          onRemove={(id) => setDeco((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) }))}
          render={(i) => <DecoBody item={i} />}
          label={decoLabel}
          pen={tool === "pen" ? { ...pen, onStroke: (s) => setDeco((d) => ({ ...d, strokes: [...d.strokes, s] })) } : null}
          background={
            bg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={bg} alt="찍은 네컷" draggable={false} className="absolute inset-0 size-full" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-ink/5">
                <Spinner />
              </div>
            )
          }
        />
      </div>
      <p className="mt-2 mb-1 text-center text-[12px] text-sub">{tool === "pen" ? "사진 위에 그려 보세요" : "끌어서 옮기고, 두 손가락으로 돌리고 키워요"}</p>
      <DecoTools
        deco={deco}
        setDeco={setDeco}
        tool={tool}
        setTool={setTool}
        pen={pen}
        setPen={setPen}
        onAdded={setSelected}
        extra={[
          {
            id: "stamp",
            label: "스탬프",
            body: (
              <div className="divide-y divide-ink/5">
                <StampRow label="날짜" checked={on.date} onChange={(date) => setOn({ ...on, date })} />
                <StampRow label={`오늘 걸음 (${n(draft.steps)})`} checked={on.steps} onChange={(steps) => setOn({ ...on, steps })} />
                {!!draft.meetCount && <StampRow label={`${draft.meetCount}번째 맞대기`} checked={on.meet} onChange={(meet) => setOn({ ...on, meet })} />}
              </div>
            ),
          },
          { id: "frame", label: "프레임", body: <PatternPicker ids={PATTERN_IDS} value={frame} onChange={setFrame} /> },
        ]}
      />
    </main>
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
