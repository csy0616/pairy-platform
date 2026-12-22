"use client";

// 콤팩트 디카 모양의 촬영 화면. 액정 안에 카메라, 아래 둥근 버튼으로 조작
//   누르는 것은 모두 진짜 버튼이고, 장식(렌즈 · 플래시)은 촬영 중에만 켜짐

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { vibrate } from "@/lib/device";
import { SHOT_FOR, type ShotFor } from "@/lib/booth/handoff";
import { IconBack } from "@/components/icons";
import { cx } from "@/components/ui";
import { BoothTabs } from "./BoothTabs";

export const CAMERA_SKINS = {
  pink: { label: "핑크", dot: "#f3c6d6" },
  silver: { label: "실버", dot: "#cfd2d8" },
  black: { label: "블랙", dot: "#2b272d" },
} as const;
export type CameraSkin = keyof typeof CAMERA_SKINS;
const SKIN_KEY = "pairy-camera-skin";

// 고른 카메라 색은 이 기기에만 저장
const watchers = new Set<() => void>();
let chosen: CameraSkin | null = null;
const readSkin = (): CameraSkin => {
  if (chosen) return chosen;
  try {
    const v = localStorage.getItem(SKIN_KEY) ?? "";
    chosen = v in CAMERA_SKINS ? (v as CameraSkin) : "pink";
  } catch {
    chosen = "pink";
  }
  return chosen;
};
const watch = (f: () => void) => {
  watchers.add(f);
  return () => watchers.delete(f);
};
const setSkin = (v: CameraSkin) => {
  chosen = v;
  try {
    localStorage.setItem(SKIN_KEY, v);
  } catch {
    /* 저장이 안 되면 이번만 */
  }
  watchers.forEach((f) => f());
};
export const useCameraSkin = () => [useSyncExternalStore(watch, readSkin, () => "pink" as const), setSkin] as const;

export function SkinPicker({ value, onChange }: { value: CameraSkin; onChange: (v: CameraSkin) => void }) {
  return (
    <div role="radiogroup" aria-label="카메라 색" className="flex gap-3">
      {(Object.keys(CAMERA_SKINS) as CameraSkin[]).map((s) => (
        <button key={s} role="radio" aria-checked={value === s} onClick={() => onChange(s)} className="w-14 text-center text-[12px]">
          <span className={cx("mx-auto block size-11 rounded-full ring-1 ring-ink/20", value === s && "ring-[3px] ring-(--t-accent) ring-offset-2")} style={{ background: CAMERA_SKINS[s].dot }} />
          <span className={cx("mt-1.5 block", value === s ? "font-bold" : "text-sub")}>{CAMERA_SKINS[s].label}</span>
        </button>
      ))}
    </div>
  );
}

export type PadKey = { label: string; icon: ReactNode; href?: string; onClick?: () => void; on?: boolean };
type Slide<T> = { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void };

/** to 가 있으면 학생증 · 포카에 넣을 사진을 찍는 중: 탭 대신 돌아가기만 */
export function BoothHeader({ current, to }: { current: string; to?: ShotFor | null }) {
  const router = useRouter();
  if (to)
    return (
      <header className="pt-safe flex items-center">
        <button aria-label="뒤로" onClick={() => router.back()} className="-ml-3 flex size-11 items-center justify-center">
          <IconBack />
        </button>
        <h1 className="my-1.5 flex h-[46px] flex-1 items-center justify-center text-[17px] font-bold">{SHOT_FOR[to].name}에 넣을 사진 찍기</h1>
        <span className="w-8" />
      </header>
    );
  return (
    <header className="pt-safe flex items-center">
      <Link href="/home" aria-label="홈으로" className="-ml-3 flex size-11 items-center justify-center">
        <IconBack />
      </Link>
      <BoothTabs current={current} className="my-1.5" />
      <span className="w-8" />
    </header>
  );
}

export function Digicam<T extends string | number>({
  skin,
  aspect,
  shooting,
  ready,
  shutterLabel,
  onShutter,
  onMenu,
  pad,
  slide,
  osd,
  children,
}: {
  skin: CameraSkin;
  /** 찍히는 사진의 가로 ÷ 세로 */
  aspect: number;
  shooting: boolean;
  ready: boolean;
  shutterLabel: string;
  onShutter: () => void;
  onMenu: () => void;
  pad: { up: PadKey; left: PadKey; right: PadKey; down: PadKey };
  slide: Slide<T>;
  /** 액정 위 글자 */
  osd: ReactNode;
  children: ReactNode;
}) {
  const key = (at: string, k: PadKey) => {
    const body = (
      <>
        {k.icon}
        <span>{k.label}</span>
      </>
    );
    const cls = `dc-key dc-${at}`;
    return k.href && !shooting ? (
      <Link href={k.href} className={cls} data-on={k.on || undefined}>
        {body}
      </Link>
    ) : (
      <button className={cls} data-on={k.on || undefined} disabled={shooting} onClick={() => (vibrate(10), k.onClick?.())}>
        {body}
      </button>
    );
  };
  return (
    <div className="dc" data-skin={skin} data-shooting={shooting || undefined}>
      <div className="dc-face">
        <span className="dc-brand" aria-hidden>
          <b>Pairy</b>
          POCKET CCD
        </span>
        <span aria-hidden className="dc-flash" />
        <span aria-hidden className="dc-led" />
        <span aria-hidden className="dc-lens">
          <i />
        </span>
      </div>
      <div className="dc-lcd">
        <div className="dc-view">
          <div style={{ width: `min(100cqw, 100cqh * ${aspect})` }}>{children}</div>
        </div>
        <div className="dc-osd">{osd}</div>
      </div>
      <div className="dc-controls">
        <Link href="/photos" className="dc-album" aria-disabled={shooting} tabIndex={shooting ? -1 : undefined}>
          앨범
        </Link>
        <div className="dc-pad">
          {key("up", pad.up)}
          {key("left", pad.left)}
          {key("right", pad.right)}
          {key("down", pad.down)}
          <button aria-label={shutterLabel} onClick={onShutter} disabled={shooting || !ready} className="dc-shutter" />
        </div>
        <button onClick={onMenu} disabled={shooting} className="dc-menu">
          <svg viewBox="-50 -50 100 100" aria-hidden>
            {[0, 72, 144, 216, 288].map((r) => (
              <path key={r} transform={`rotate(${r})`} d="M0-6C-19-14-22-38-8-45c4-1 6 2 8 5 2-3 4-6 8-5C22-38 19-14 0-6z" />
            ))}
            <circle r="7.5" />
          </svg>
          메뉴
        </button>
      </div>
      <div role="radiogroup" aria-label={slide.label} className="dc-slide">
        {slide.options.map((o) => (
          <button key={o.id} role="radio" aria-checked={slide.value === o.id} disabled={shooting} onClick={() => slide.onChange(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
