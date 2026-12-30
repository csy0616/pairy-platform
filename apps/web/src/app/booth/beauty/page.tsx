"use client";

// 뽀샵 보정: 찍기 전에 세트를 고르거나 항목별로 0~5단계. 누르고 있으면 원본 비교

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BEAUTY_LABEL, BEAUTY_OFF, BEAUTY_PRESETS, loadBeauty, sameBeauty, saveBeauty, type Beauty } from "@/lib/booth/beauty";
import { Button, TopBar, cx } from "@/components/ui";
import { CameraView } from "@/components/booth/CameraView";
import { useCamera } from "@/components/booth/useCamera";

export default function BeautyPage() {
  const router = useRouter();
  const camera = useCamera();
  const [value, setValue] = useState<Beauty>(BEAUTY_OFF);
  const [compare, setCompare] = useState(false);
  const [faces, setFaces] = useState<number | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setValue(loadBeauty()), 0);
    return () => clearTimeout(t);
  }, []);

  const change = (v: Beauty) => {
    setValue(v);
    saveBeauty(v);
  };

  return (
    <main className="px-5 pb-8">
      <TopBar
        back
        title="뽀샵 보정"
        className="-mx-5"
        right={
          <button onClick={() => change(BEAUTY_OFF)} className="px-1 text-[15px] font-bold text-violet">
            초기화
          </button>
        }
      />
      <div className="mx-auto" style={{ maxWidth: "min(100%, 34dvh)" }}>
        <CameraView camera={camera} aspect={3 / 4} beauty={compare ? BEAUTY_OFF : value} onFaces={setFaces}>
          <span className="absolute top-3 left-3 rounded-full bg-[#1f1a22]/60 px-3 py-1 text-[12px] font-bold text-[#fff]">{compare ? "원본" : "보정"}</span>
          <button
            aria-pressed={compare}
            onClick={() => setCompare((v) => !v)}
            className="absolute right-3 bottom-3 rounded-full bg-[#1f1a22]/60 px-4 py-2 text-[13px] font-bold text-[#fff]"
          >
            {compare ? "보정 보기" : "원본 보기"}
          </button>
        </CameraView>
      </div>
      <p aria-live="polite" className="mt-2 h-5 text-center text-[12px] text-sub">
        {faces === -1 ? "얼굴 보정을 불러오지 못했어요. 인터넷을 확인해 주세요." : faces === 0 ? "얼굴이 보이면 보정이 적용돼요" : ""}
      </p>

      <h2 className="mt-2 mb-2 text-[15px] font-bold">한 번에 고르기</h2>
      <div className="grid grid-cols-4 gap-2">
        {BEAUTY_PRESETS.map((p) => (
          <button key={p.name} aria-pressed={sameBeauty(p.value, value)} onClick={() => change(p.value)} className={cx("h-11 rounded-[14px] text-[13px] font-bold", sameBeauty(p.value, value) ? "grad-primary" : "glass")}>
            {p.name}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3.5">
        {(Object.keys(BEAUTY_LABEL) as (keyof Beauty)[]).map((k) => (
          <div key={k} className="flex items-center gap-3">
            <label htmlFor={`b-${k}`} className="w-20 text-[14px] font-bold">
              {BEAUTY_LABEL[k]}
            </label>
            <input id={`b-${k}`} type="range" min={0} max={5} step={1} value={value[k]} onChange={(e) => change({ ...value, [k]: Number(e.target.value) })} className="h-8 flex-1 accent-(--t-accent)" />
            <span className="w-4 text-right text-[14px] font-bold tabular-nums">{value[k]}</span>
          </div>
        ))}
      </div>

      <p className="mt-5 text-center text-[12px] leading-relaxed text-sub">
        같이 찍는 사람 모두에게 똑같이 적용돼요. 원본도 함께 저장해요.
        <br />
        보정은 이 기기 안에서만 하고, 얼굴 정보는 저장하지 않아요.
      </p>
      <Button className="mt-4" onClick={() => router.back()}>
        이대로 찍기
      </Button>
    </main>
  );
}
