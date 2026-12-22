"use client";

import { useRef, useState } from "react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/hooks";
import { loadImage, makeCanvas, resizeFile } from "@/lib/image";
import { BEAUTY_OFF } from "@/lib/booth/beauty";
import { Button, Sheet, Spinner, useToast } from "@/components/ui";
import { IconFlip } from "@/components/icons";
import { CameraView } from "./CameraView";
import { useCamera } from "./useCamera";

const ASPECT = 3 / 4;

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
  const gallery = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [shooting, setShooting] = useState(false);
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

  if (shooting && !busy) return <Shoot onPick={onPick} onFile={fromFile} onBack={() => setShooting(false)} />;
  return (
    <div className="pb-2">
      <h3 className="mb-4 text-[20px] font-bold">사진 고르기</h3>
      <div className="flex gap-2">
        <Button size="md" variant="glass" className="flex-1" onClick={() => setShooting(true)} disabled={busy}>
          새로 찍기
        </Button>
        <Button size="md" variant="glass" className="flex-1" onClick={() => gallery.current?.click()} disabled={busy}>
          갤러리
        </Button>
      </div>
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

/** 앱 안에서 바로 찍기. 파일 입력의 capture 는 PC 에서 무시되고 파일 창이 떠서, 카메라를 못 열 때 폰에서만 대신 씀 */
function Shoot({ onPick, onFile, onBack }: { onPick: (c: HTMLCanvasElement) => void; onFile: (e: React.ChangeEvent<HTMLInputElement>) => void; onBack: () => void }) {
  const camera = useCamera();
  const phone = useRef<HTMLInputElement>(null);
  const [shot, setShot] = useState<{ canvas: HTMLCanvasElement; url: string } | null>(null);

  const shoot = () => {
    const canvas = camera.grab(ASPECT, 1200);
    if (canvas) setShot({ canvas, url: canvas.toDataURL("image/jpeg", 0.85) });
  };

  return (
    <div className="pb-2">
      <div className="mb-3 flex min-h-11 items-center justify-between">
        <h3 className="text-[20px] font-bold">새로 찍기</h3>
        {!shot && camera.ready && (
          <button aria-label="앞뒤 카메라 바꾸기" onClick={camera.flip} className="-mr-2 flex size-11 items-center justify-center">
            <IconFlip />
          </button>
        )}
      </div>
      <div className="mx-auto" style={{ width: `min(100%, 60dvh * ${ASPECT})` }}>
        {/* 찍은 뒤에도 카메라는 켜 둬야 '다시 찍기'가 바로 됨 */}
        <CameraView camera={camera} aspect={ASPECT} beauty={BEAUTY_OFF}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shot && <img src={shot.url} alt="방금 찍은 사진" className="absolute inset-0 size-full object-cover" />}
        </CameraView>
      </div>
      {camera.error && (
        <Button size="md" variant="glass" className="mt-4 hidden w-full pointer-coarse:flex" onClick={() => phone.current?.click()}>
          폰 카메라 앱으로 찍기
        </Button>
      )}
      <input ref={phone} type="file" accept="image/*" capture="user" hidden onChange={onFile} />
      <div className="mt-4 flex gap-2">
        <Button size="md" variant="glass" className="flex-1" onClick={shot ? () => setShot(null) : onBack}>
          {shot ? "다시 찍기" : "뒤로"}
        </Button>
        <Button size="md" className="flex-1" onClick={shot ? () => onPick(shot.canvas) : shoot} disabled={!shot && !camera.ready}>
          {shot ? "이 사진 쓰기" : "찍기"}
        </Button>
      </div>
    </div>
  );
}
