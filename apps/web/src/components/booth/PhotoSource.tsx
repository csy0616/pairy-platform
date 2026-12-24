"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/hooks";
import { loadImage, makeCanvas, resizeFile } from "@/lib/image";
import type { ShotFor } from "@/lib/booth/handoff";
import { BEAUTY_OFF } from "@/lib/booth/beauty";
import { Button, Sheet, Spinner, useToast } from "@/components/ui";
import { IconChevron, IconFlip } from "@/components/icons";
import { useStrobe } from "@/components/fx/Strobe";
import { CameraView } from "./CameraView";
import { useCamera } from "./useCamera";

const ASPECT = 3 / 4;

/** studio 가 있으면 "새로 찍기"가 증명사진 · 스티커사진 카메라로 감. leave 는 떠나기 전에 만들던 것을 맡기는 일 */
type Studio = { to: ShotFor; leave: () => void };

/** 사진 고르기: 카메라 · 갤러리 · 앨범 */
export function PhotoSource({ open, onClose, onPick, studio, many = 1 }: { open: boolean; onClose: () => void; onPick: (c: HTMLCanvasElement) => void; studio?: Studio; /** 갤러리에서 한 번에 고를 수 있는 장수. 고른 순서대로 onPick 을 부름 */ many?: number }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <Body
        many={many}
        studio={studio && { ...studio, leave: () => (studio.leave(), onClose()) }}
        onPick={(c) => {
          onPick(c);
          onClose();
        }}
      />
    </Sheet>
  );
}

function Body({ onPick, studio, many }: { onPick: (c: HTMLCanvasElement) => void; studio?: Studio; many: number }) {
  const toast = useToast();
  const gallery = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [shooting, setShooting] = useState(false);
  const { data } = useLoad(() => api.listPhotos(["booth", "id"]));

  const run = async (...make: (() => Promise<HTMLCanvasElement>)[]) => {
    setBusy(true);
    try {
      for (const m of make) onPick(await m());
    } catch {
      toast("이 사진은 열 수 없어요");
      setBusy(false);
    }
  };
  const fromFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, many);
    e.target.value = "";
    if (files.length) run(...files.map((f) => () => resizeFile(f, 1800)));
  };
  const fromAlbum = (url: string) =>
    run(async () => {
      const img = await loadImage(url);
      const [c, g] = makeCanvas(img.naturalWidth, img.naturalHeight);
      g.drawImage(img, 0, 0);
      return c;
    });

  if (shooting && studio) return <Studios {...studio} onBack={() => setShooting(false)} />;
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
      <input ref={gallery} type="file" accept="image/*" multiple={many > 1} hidden onChange={fromFile} />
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
                  <img src={p.url} alt="" className="aspect-square w-full rounded-[3px] object-cover" />
                </button>
              ))}
            </div>
          </>
        )
      )}
    </div>
  );
}

const STUDIOS = [
  { path: "/booth/id", label: "증명사진으로 찍기", desc: "얼굴 점선에 맞춰 찍고 배경색까지 골라요" },
  { path: "/booth", label: "스티커사진으로 찍기", desc: "프리쿠라처럼 찍고 마음에 드는 한 컷만 넣어요" },
];
function Studios({ to, leave, onBack }: Studio & { onBack: () => void }) {
  return (
    <div className="pb-2">
      <h3 className="mb-4 text-[20px] font-bold">새로 찍기</h3>
      <div className="space-y-2.5">
        {STUDIOS.map((s) => (
          <Link key={s.path} href={`${s.path}?for=${to}`} onClick={leave} className="glass flex items-center gap-3 rounded-[4px] px-4 py-3.5">
            <span className="flex-1">
              <span className="block text-[16px] font-bold">{s.label}</span>
              <span className="mt-0.5 block text-[13px] text-sub">{s.desc}</span>
            </span>
            <IconChevron className="text-mute" />
          </Link>
        ))}
      </div>
      <Button size="md" variant="ghost" className="mt-2" onClick={onBack}>
        뒤로
      </Button>
    </div>
  );
}

/** 앱 안에서 바로 찍기. 파일 입력의 capture 는 PC 에서 무시되고 파일 창이 떠서, 카메라를 못 열 때 폰에서만 대신 씀 */
export function Shoot({ onPick, onFile, onBack }: { onPick: (c: HTMLCanvasElement) => void; onFile: (e: React.ChangeEvent<HTMLInputElement>) => void; onBack: () => void }) {
  const camera = useCamera();
  const phone = useRef<HTMLInputElement>(null);
  const [wide, setWide] = useState(false);
  const aspect = wide ? 1 / ASPECT : ASPECT;
  const { fire, strobe } = useStrobe();
  const [shot, setShot] = useState<{ canvas: HTMLCanvasElement; url: string } | null>(null);

  const shoot = async () => {
    const canvas = await fire(() => camera.grab(aspect, wide ? 1600 : 1200));
    if (canvas) setShot({ canvas, url: canvas.toDataURL("image/jpeg", 0.85) });
  };

  return (
    <div className="pb-2">
      <div className="mb-3 flex min-h-11 items-center justify-between">
        <h3 className="text-[20px] font-bold">새로 찍기</h3>
        {!shot && camera.ready && (
          <span className="flex gap-1.5">
            <button aria-pressed={wide} onClick={() => setWide(!wide)} className="key key-sm h-11 px-3.5 text-[13px] font-semibold">
              {wide ? "세로로" : "가로로"}
            </button>
            <button aria-label="앞뒤 카메라 바꾸기" onClick={camera.flip} className="key key-sm flex size-11 items-center justify-center">
              <IconFlip size={19.5} />
            </button>
          </span>
        )}
      </div>
      {strobe}
      <div className="screen mx-auto" style={{ width: `min(100%, 56dvh * ${aspect})` }}>
        {/* 찍은 뒤에도 카메라는 켜 둬야 '다시 찍기'가 바로 됨 */}
        <CameraView camera={camera} aspect={aspect} beauty={BEAUTY_OFF} className="rounded-none">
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
