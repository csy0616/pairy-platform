"use client";

// 사진 고르기 · 사진 맞추기 (비율 · 위치 · 확대)

import { useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import { clamp } from "@/lib/booth/deco";
import { kstDate } from "@/lib/date";
import { RATIOS, frameOf, isFree, winAspect, type PhotoItem, type Shot } from "@/lib/diary";
import { errorMessage } from "@/lib/errors";
import { resizeFile } from "@/lib/image";
import type { Photo } from "@/lib/types";
import { uploadPhoto } from "@/lib/upload";
import { IconCamera, IconImage } from "@/components/icons";
import { Button, Sheet, Spinner, cx, useToast } from "@/components/ui";

type PickerProps = { open: boolean; day: string; photos: Photo[]; /** 여러 장을 한꺼번에 */ multi: boolean; onClose: () => void; onPick: (photos: Photo[]) => void };

export function PhotoPicker(p: PickerProps) {
  return (
    <Sheet open={p.open} onClose={p.onClose}>
      <Picker {...p} />
    </Sheet>
  );
}

function Picker({ day, photos, multi, onPick }: PickerProps) {
  const toast = useToast();
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<Photo[]>([]);
  const today = photos.filter((p) => kstDate(new Date(p.created_at)) === day);
  const rest = photos.filter((p) => !today.includes(p));

  const files = async (e: ChangeEvent<HTMLInputElement>) => {
    const list = [...(e.target.files ?? [])].slice(0, multi ? 8 : 1);
    e.target.value = "";
    if (!list.length) return;
    setBusy(true);
    try {
      const done: Photo[] = [];
      for (const f of list) done.push(await uploadPhoto(await resizeFile(f, 1800)));
      onPick(done);
    } catch (err) {
      toast(errorMessage(err));
      setBusy(false);
    }
  };
  const tap = (p: Photo) => (multi ? setPicked((l) => (l.includes(p) ? l.filter((x) => x !== p) : [...l, p])) : onPick([p]));
  const grid = (label: string, list: Photo[]) =>
    list.length > 0 && (
      <section>
        <h4 className="mt-4 mb-2 text-[13px] font-bold text-sub">{label}</h4>
        <div className="grid grid-cols-4 gap-1.5">
          {list.map((p) => {
            const at = picked.indexOf(p);
            return (
              <button key={p.id} aria-label={`${p.people.map((x) => x.nickname).join(", ")} 사진`} aria-pressed={multi ? at >= 0 : undefined} onClick={() => tap(p)} className="relative aspect-square overflow-hidden rounded-[10px] active:opacity-70">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" loading="lazy" className={cx("size-full object-cover transition", at >= 0 && "scale-90 rounded-[8px]")} />
                {at >= 0 && <span className="accent-fill absolute top-1 right-1 flex size-6 items-center justify-center rounded-full text-[12px] font-bold text-white tabular-nums">{at + 1}</span>}
              </button>
            );
          })}
        </div>
      </section>
    );
  return (
    <div className="pb-2">
      <h3 className="mb-3 text-[20px] font-bold">사진 넣기</h3>
      <div className="grid grid-cols-2 gap-2">
        <Button size="md" variant="glass" onClick={() => camera.current?.click()} disabled={busy}>
          <IconCamera size={18} /> 찍기
        </Button>
        <Button size="md" variant="glass" onClick={() => gallery.current?.click()} disabled={busy}>
          <IconImage size={18} /> 갤러리
        </Button>
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={files} />
      <input ref={gallery} type="file" accept="image/*" multiple={multi} hidden onChange={files} />
      {busy ? (
        <div className="flex h-40 items-center justify-center">
          <Spinner />
        </div>
      ) : (
        <div className="max-h-[46dvh] overflow-y-auto">
          {grid("이날 찍은 사진", today)}
          {grid("앨범", rest)}
          {!photos.length && <p className="py-10 text-center text-[14px] text-sub">앨범이 비어 있어요. 찍거나 갤러리에서 골라 주세요</p>}
        </div>
      )}
      {multi && picked.length > 0 && !busy && (
        <Button className="mt-4" onClick={() => onPick(picked)}>
          {picked.length}장 넣기
        </Button>
      )}
    </div>
  );
}

type CropProps = { item: PhotoItem; slot: number; url: string; slotColor: string; onClose: () => void; onDone: (p: { shot: Shot; aspect: number }) => void };

/** 끌어서 위치, 두 손가락이나 막대로 확대. 틀 없는 사진은 비율도 */
export function CropSheet({ item, slot, url, slotColor, onClose, onDone }: CropProps) {
  const [now, setNow] = useState<Shot>(item.photos[slot]!);
  const [aspect, setAspect] = useState(item.aspect);
  const [own, setOwn] = useState<number | null>(null); // 사진의 원래 비율
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const f = frameOf(item.frame, aspect);
  const a = winAspect(f, slot);

  const span = () => {
    const [p, q] = [...fingers.current.values()];
    return q ? { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, d: Math.hypot(p.x - q.x, p.y - q.y) } : { ...p, d: 0 };
  };
  const move = (e: PointerEvent) => {
    if (!fingers.current.has(e.pointerId) || !box.current || !img.current?.naturalWidth) return;
    const from = span();
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const to = span();
    const { width: w, height: h } = box.current.getBoundingClientRect();
    const { naturalWidth: iw, naturalHeight: ih } = img.current;
    setNow((s) => {
      const z = clamp(from.d ? (s.z * to.d) / from.d : s.z, 1, 4);
      const k = Math.max(w / iw, h / ih) * z;
      const [ox, oy] = [iw * k - w, ih * k - h]; // 칸 밖으로 넘친 길이
      return { ...s, z, x: ox > 1 ? clamp(s.x - (to.x - from.x) / ox, 0, 1) : s.x, y: oy > 1 ? clamp(s.y - (to.y - from.y) / oy, 0, 1) : s.y };
    });
  };
  const lift = (e: PointerEvent) => void fingers.current.delete(e.pointerId);
  const ratios = [...(own ? [["원본", own]] : []), ...RATIOS] as [string, number][];
  const origin = `${now.x * 100}% ${now.y * 100}%`;
  return (
    <Sheet open onClose={onClose}>
      <h3 className="mb-3 text-[20px] font-bold">사진 맞추기</h3>
      <div className="flex h-[44dvh] items-center justify-center rounded-[18px] bg-ink/5 p-4 [container-type:size]">
        <div
          ref={box}
          className="cursor-grab touch-none overflow-hidden select-none active:cursor-grabbing"
          style={{ aspectRatio: a, width: `min(100cqw, ${a * 100}cqh)`, background: slotColor, borderRadius: item.frame === "photo" ? 14 : undefined, clipPath: f.shape && `polygon(${f.shape.map(([x, y]) => `${x * 100}% ${y * 100}%`).join(",")})` }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          }}
          onPointerMove={move}
          onPointerUp={lift}
          onPointerCancel={lift}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={img} src={url} alt="" draggable={false} onLoad={(e) => setOwn(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} className="size-full object-cover" style={{ objectPosition: origin, transform: `scale(${now.z})`, transformOrigin: origin }} />
        </div>
      </div>
      <label className="mt-4 flex items-center gap-3 text-[13px] font-bold">
        확대
        <input type="range" min={1} max={4} step={0.02} value={now.z} onChange={(e) => setNow({ ...now, z: Number(e.target.value) })} className="h-8 flex-1 accent-(--t-accent)" />
      </label>
      {isFree(item.frame) && (
        <div role="radiogroup" aria-label="사진 비율" className="-mx-5 mt-1 flex gap-1.5 overflow-x-auto px-5 py-1">
          {ratios.map(([label, r], i) => {
            const on = i === ratios.findIndex(([, x]) => Math.abs(x - aspect) < 0.005);
            return (
              <button key={label} role="radio" aria-checked={on} onClick={() => setAspect(r)} className={cx("flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-[14px] text-[12px]", on ? "bg-ink/10 font-bold" : "text-sub")}>
                <span aria-hidden className="rounded-[2px] border-[1.5px] border-current" style={{ aspectRatio: r, [r > 1 ? "width" : "height"]: 20 }} />
                {label}
              </button>
            );
          })}
        </div>
      )}
      <Button className="mt-4 mb-2" onClick={() => onDone({ shot: now, aspect })}>
        완료
      </Button>
    </Sheet>
  );
}
