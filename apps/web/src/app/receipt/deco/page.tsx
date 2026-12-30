"use client";

// 꾸미는 오늘의 영수증: 오늘 영수증 위에 스티커 · 펜 · 글자 -> 앨범에 저장하면 스토리 크기 · 스티커북 붙이기로 이어짐

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { loadDayLog, withSong } from "@/lib/day-song";
import { errorMessage } from "@/lib/errors";
import { useHistory } from "@/lib/history";
import { useLoad } from "@/lib/hooks";
import { loadImage } from "@/lib/image";
import { sayDeco } from "@/lib/booth/deco-say";
import { EMPTY_DECO, actOn, type Deco } from "@/lib/booth/deco";
import { buildReceipt } from "@/lib/receipt";
import { receiptImage, saveSlip } from "@/lib/receipt-image";
import { readForm, readTint } from "@/lib/receipt-draw";
import { Button, ErrorState, Loading, Sheet, goBack, useToast } from "@/components/ui";
import { DecoBoard, DecoBody, decoLabel } from "@/components/booth/DecoBoard";
import { Machine } from "@/components/booth/Machine";
import { DEFAULT_PEN, DecoTools } from "@/components/booth/DecoTools";

type Paper = { blob: Blob; url: string; w: number; h: number; /** 꾸민 것을 이 기기에 둘 자리 */ key: string };
/** 나갔다 와도 꾸민 그대로. 오늘 것만 둠 */
const KEEP = "pairy-receipt-deco";
const kept = (key: string): Deco => {
  try {
    const v = JSON.parse(localStorage.getItem(KEEP) ?? "null");
    return v?.key === key ? v.deco : EMPTY_DECO;
  } catch {
    return EMPTY_DECO;
  }
};
const keep = (key: string, deco: Deco) => {
  try {
    localStorage.setItem(KEEP, JSON.stringify({ key, deco }));
  } catch {
    /* 저장이 안 되면 이번만 */
  }
};

export default function ReceiptDecoPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Loader />
    </Suspense>
  );
}

function Loader() {
  const sp = useSearchParams();
  const { data, error, loading, reload } = useLoad(async () => {
    const data = await api.getReceipt();
    const { log, songs } = await loadDayLog(data.day);
    const blob = await receiptImage(buildReceipt(data, undefined, withSong(log, songs)), readForm(sp.get("form")), readTint(sp.get("tint")));
    if (!blob) throw new Error("영수증 이미지를 만들지 못했어요");
    const url = URL.createObjectURL(blob);
    const img = await loadImage(url);
    return { blob, url, w: img.naturalWidth, h: img.naturalHeight, key: `${data.day} ${readForm(sp.get("form"))}` };
  });
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "영수증을 불러오지 못했어요."} onRetry={() => reload()} />;
  return <Edit paper={data} />;
}

function Edit({ paper }: { paper: Paper }) {
  const router = useRouter();
  const toast = useToast();
  const [deco, setDeco] = useState<Deco>(() => kept(paper.key));
  const [tool, setTool] = useState("sticker");
  const [pen, setPen] = useState(DEFAULT_PEN);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState<null | "binder" | "photo">(null);
  const [finishing, setFinishing] = useState(false);
  const history = useHistory(deco, (t) => {
    setDeco(t);
    setSelected(null);
  }, (a, b) => sayDeco(a, b) ?? "꾸미기");
  useEffect(() => keep(paper.key, deco), [paper.key, deco]);
  /** 되돌릴 수 있게 바꾸기 */
  const change = (d: Deco) => {
    history.push();
    setDeco(d);
  };
  useEffect(() => () => URL.revokeObjectURL(paper.url), [paper.url]);

  const save = async (to: "binder" | "photo") => {
    setSaving(to);
    try {
      const p = await saveSlip(paper.blob, deco);
      router.replace(to === "binder" ? `/binder?slip=${p.id}` : `/photo/${p.id}?new=1`);
    } catch (e) {
      toast(errorMessage(e));
      setSaving(null);
    }
  };

  return (
    <Machine
      back={() => goBack(router, "/receipt")}
      inner={selected ? () => setSelected(null) : null}
      exit="영수증으로 돌아가기"
      title="영수증 꾸미기"
      ready
      saving={saving !== null}
      onDone={() => setFinishing(true)}
      aspect={paper.w / paper.h}
      stage={
        <DecoBoard
          items={deco.items}
          strokes={deco.strokes}
          aspect={paper.w / paper.h}
          selected={selected}
          onSelect={setSelected}
          onMove={(id, p) => {
            history.push(`move ${id}`);
            setDeco((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }));
          }}
          onRemove={(id) => change({ ...deco, items: deco.items.filter((i) => i.id !== id) })}
          render={(i) => <DecoBody item={i} />}
          label={decoLabel}
          pen={tool === "pen" ? { ...pen, onStroke: (s) => change({ ...deco, strokes: [...deco.strokes, s] }) } : null}
          // eslint-disable-next-line @next/next/no-img-element
          background={<img src={paper.url} alt="오늘의 영수증" draggable={false} className="absolute inset-0 size-full" />}
        />
      }
      hint={tool === "pen" ? "영수증 위에 바로 그려요" : "끌어서 옮기고, 두 손가락으로 돌리고 키워요"}
      history={history}
      picked={
        selected && deco.items.some((i) => i.id === selected)
          ? (act) => {
              const r = actOn(deco.items, selected, act);
              change({ ...deco, items: r.items });
              setSelected(r.selected);
            }
          : null
      }
      clear={
        deco.items.length || deco.strokes.length
          ? () => {
              change(EMPTY_DECO);
              setSelected(null);
              toast("모두 지웠어요. 되돌리기로 돌아올 수 있어요");
            }
          : null
      }
    >
      <DecoTools deco={deco} setDeco={change} tool={tool} setTool={setTool} pen={pen} setPen={setPen} onAdded={setSelected} />
      <Sheet open={finishing} onClose={() => setFinishing(false)}>
        <h2 className="text-[22px] font-bold">어디에 넣을까요?</h2>
        <div className="mt-5 space-y-2.5 pb-2">
          <Button onClick={() => save("binder")} loading={saving === "binder"} disabled={!!saving}>
            바인더에 넣기
          </Button>
          <Button variant="glass" onClick={() => save("photo")} loading={saving === "photo"} disabled={!!saving}>
            사진으로 저장하고 공유하기
          </Button>
        </div>
      </Sheet>
    </Machine>
  );
}
