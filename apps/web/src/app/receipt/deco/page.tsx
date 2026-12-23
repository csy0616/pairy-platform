"use client";

// 꾸미는 오늘의 영수증: 오늘 영수증 위에 스티커 · 펜 · 글자 -> 앨범에 저장하면 스토리 크기 · 스티커북 붙이기로 이어짐

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { useHistory } from "@/lib/history";
import { useLoad } from "@/lib/hooks";
import { canvasBlob, loadImage, makeCanvas } from "@/lib/image";
import { EMPTY_DECO, actOn, drawDeco, type Deco } from "@/lib/booth/deco";
import { buildReceipt } from "@/lib/receipt";
import { receiptImage } from "@/lib/receipt-image";
import { readForm, readTint } from "@/lib/receipt-draw";
import { ErrorState, Loading, useToast } from "@/components/ui";
import { DecoBoard, DecoBody, decoLabel } from "@/components/booth/DecoBoard";
import { Machine } from "@/components/booth/Machine";
import { DEFAULT_PEN, DecoTools } from "@/components/booth/DecoTools";

type Paper = { url: string; w: number; h: number };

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
    const log = await api.getDayLog(data.day).catch(() => null);
    const blob = await receiptImage(buildReceipt(data, undefined, log), readForm(sp.get("form")), readTint(sp.get("tint")));
    if (!blob) throw new Error("영수증 이미지를 만들지 못했어요");
    const url = URL.createObjectURL(blob);
    const img = await loadImage(url);
    return { url, w: img.naturalWidth, h: img.naturalHeight };
  });
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? "영수증을 불러오지 못했어요."} onRetry={() => reload()} />;
  return <Edit paper={data} />;
}

function Edit({ paper }: { paper: Paper }) {
  const router = useRouter();
  const toast = useToast();
  const [deco, setDeco] = useState<Deco>(EMPTY_DECO);
  const [tool, setTool] = useState("sticker");
  const [pen, setPen] = useState(DEFAULT_PEN);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const history = useHistory(deco, (t) => {
    setDeco(t);
    setSelected(null);
  });
  /** 되돌릴 수 있게 바꾸기 (끌어서 옮기는 건 빼고) */
  const change = (d: Deco) => {
    history.push();
    setDeco(d);
  };
  useEffect(() => () => URL.revokeObjectURL(paper.url), [paper.url]);

  const save = async () => {
    setSaving(true);
    try {
      const [c, g] = makeCanvas(paper.w, paper.h);
      g.drawImage(await loadImage(paper.url), 0, 0);
      await drawDeco(g, deco, c.width, c.height);
      const p = await api.savePhoto({ blob: await canvasBlob(c, "image/jpeg", 0.93), kind: "receipt", width: c.width, height: c.height });
      router.replace(`/photo/${p.id}?new=1`);
    } catch (e) {
      toast(errorMessage(e));
      setSaving(false);
    }
  };

  return (
    <Machine
      back="/receipt"
      title="영수증 꾸미기"
      ready
      saving={saving}
      onDone={save}
      aspect={paper.w / paper.h}
      stage={
        <DecoBoard
          items={deco.items}
          strokes={deco.strokes}
          aspect={paper.w / paper.h}
          selected={selected}
          onSelect={setSelected}
          onMove={(id, p) => setDeco((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }))}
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
    </Machine>
  );
}
