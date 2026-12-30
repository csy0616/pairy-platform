"use client";

// 카메라 몸체 고르기: 촬영 화면의 전체 보기와 설정의 테마 화면에서 같이 씀

import { CAMERA_SKINS, setCameraSkin, useCameraSkin, type CameraSkin } from "@/lib/booth/camera-skin";
import { cx } from "@/components/ui";

export function SkinPicker() {
  const { picked, auto } = useCameraSkin();
  const one = (id: CameraSkin | null, label: string, dot: string) => (
    <button key={label} role="radio" aria-checked={picked === id} onClick={() => setCameraSkin(id)} className="text-center text-[12px]">
      <span className={cx("bead mx-auto size-12", picked === id && "is-on")} style={{ background: dot }} />
      <span className={cx("mt-1.5 block break-keep", picked === id ? "font-bold" : "text-sub")}>{label}</span>
    </button>
  );
  return (
    <>
      <div role="radiogroup" aria-label="카메라 고르기" className="grid grid-cols-4 gap-x-1 gap-y-4 py-1">
        {one(null, "테마에 맞게", CAMERA_SKINS[auto].dot)}
        {(Object.keys(CAMERA_SKINS) as CameraSkin[]).map((s) => one(s, CAMERA_SKINS[s].label, CAMERA_SKINS[s].dot))}
      </div>
      {picked === null && <p className="mt-3 text-[13px] text-sub">지금 테마에는 {CAMERA_SKINS[auto].label} 카메라가 나와요</p>}
    </>
  );
}
