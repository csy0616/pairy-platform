"use client";

// 꾸미는 갓생 영수증: 오늘 영수증 위에 스티커 · 펜 · 글자 -> 앨범에 저장하면 스토리 크기 · 스티커북 붙이기로 이어짐

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { useLoad } from "@/lib/hooks";
import { canvasBlob, loadImage, makeCanvas } from "@/lib/image";
import { EMPTY_DECO, drawDeco, type Deco } from "@/lib/booth/deco";
import { buildReceipt } from "@/lib/receipt";
import { receiptImage } from "@/lib/receipt-image";
import { ErrorState, Loading, Spinner, TopBar, useToast } from "@/components/ui";
import { DecoBoard, DecoBody, decoLabel } from "@/components/booth/DecoBoard";
import { DEFAULT_PEN, DecoTools } from "@/components/booth/DecoTools";

type Paper = { url: string; w: number; h: number };

export default function ReceiptDecoPage() {
  const { data, error, loading, reload } = useLoad(async () => {
    const blob = await receiptImage(buildReceipt(await api.getReceipt()));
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
    <main className="px-5 pb-8">
      <TopBar
        back="/receipt"
        title="영수증 꾸미기"
        className="-mx-5"
        right={
          <button onClick={save} disabled={saving} className="grad-primary flex h-10 min-w-16 items-center justify-center rounded-full px-4 text-[14px] font-bold disabled:opacity-50">
            {saving ? <Spinner light /> : "완성"}
          </button>
        }
      />
      <div className="mx-auto" style={{ width: `min(100%, calc(54dvh * ${paper.w / paper.h}))` }}>
        <DecoBoard
          items={deco.items}
          strokes={deco.strokes}
          aspect={paper.w / paper.h}
          selected={selected}
          onSelect={setSelected}
          onMove={(id, p) => setDeco((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }))}
          onRemove={(id) => setDeco((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) }))}
          render={(i) => <DecoBody item={i} />}
          label={decoLabel}
          pen={tool === "pen" ? { ...pen, onStroke: (s) => setDeco((d) => ({ ...d, strokes: [...d.strokes, s] })) } : null}
          // eslint-disable-next-line @next/next/no-img-element
          background={<img src={paper.url} alt="오늘의 갓생 영수증" draggable={false} className="absolute inset-0 size-full" />}
        />
      </div>
      <p className="mt-2 mb-1 text-center text-[12px] text-sub">{tool === "pen" ? "영수증 위에 그려 보세요" : "끌어서 옮기고, 두 손가락으로 돌리고 키워요"}</p>
      <DecoTools deco={deco} setDeco={setDeco} tool={tool} setTool={setTool} pen={pen} setPen={setPen} onAdded={setSelected} />
    </main>
  );
}
