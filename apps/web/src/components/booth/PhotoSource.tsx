"use client";

import { useRef, useState } from "react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/hooks";
import { loadImage, makeCanvas, resizeFile } from "@/lib/image";
import { Button, Sheet, Spinner, useToast } from "@/components/ui";

/** 포카에 넣을 사진 고르기: 카메라 · 갤러리 · 앨범 */
export function PhotoSource({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (c: HTMLCanvasElement) => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <Body
        onPick={(c) => {
          onPick(c);
          onClose();
        }}
      />
    </Sheet>
  );
}

function Body({ onPick }: { onPick: (c: HTMLCanvasElement) => void }) {
  const toast = useToast();
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { data } = useLoad(() => api.listPhotos(["booth", "id"]));

  const run = async (make: () => Promise<HTMLCanvasElement>) => {
    setBusy(true);
    try {
      onPick(await make());
    } catch {
      toast("이 사진은 열 수 없어요");
      setBusy(false);
    }
  };
  const fromFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) run(() => resizeFile(f, 1800));
  };
  const fromAlbum = (url: string) =>
    run(async () => {
      const img = await loadImage(url);
      const [c, g] = makeCanvas(img.naturalWidth, img.naturalHeight);
      g.drawImage(img, 0, 0);
      return c;
    });

  return (
    <div className="pb-2">
      <h3 className="mb-4 text-[20px] font-bold">사진 고르기</h3>
      <div className="flex gap-2">
        <Button size="md" variant="glass" className="flex-1" onClick={() => camera.current?.click()} disabled={busy}>
          새로 찍기
        </Button>
        <Button size="md" variant="glass" className="flex-1" onClick={() => gallery.current?.click()} disabled={busy}>
          갤러리
        </Button>
      </div>
      <input ref={camera} type="file" accept="image/*" capture="user" hidden onChange={fromFile} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={fromFile} />
      {busy ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        !!data?.length && (
          <>
            <p className="mt-5 mb-2 text-[14px] font-bold">내 앨범</p>
            <div className="grid max-h-[40dvh] grid-cols-4 gap-2 overflow-y-auto">
              {data.map((p) => (
                <button key={p.id} aria-label={`${p.people.map((x) => x.nickname).join(", ")} 사진 고르기`} onClick={() => fromAlbum(p.url)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt="" className="aspect-square w-full rounded-[10px] object-cover" />
                </button>
              ))}
            </div>
          </>
        )
      )}
    </div>
  );
}
