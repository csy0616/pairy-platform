"use client";

// 촬영 기계 (스티커사진 · 증명사진): 한 덩어리 카메라. "프리쿠라"를 고르면 큐빅 테와 하트 셔터가 있는 핑크 부스. 검은 액정 안에 사진과 고르는 줄, 아래는 몸체와 같은 재질의 단추

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { vibrate } from "@/lib/device";
import { SHOT_FOR, type ShotFor } from "@/lib/booth/handoff";
import { IconBack, IconFlip } from "@/components/icons";
import { cx, goBack } from "@/components/ui";
import { BoothTabs } from "./BoothTabs";

export const CAMERA_SKINS = {
  pink: { label: "핑크", dot: "#f0c9d7" },
  silver: { label: "실버", dot: "#d3d6da" },
  black: { label: "블랙", dot: "#2f2d32" },
  puri: { label: "프리쿠라", dot: "#e0246f" },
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
    <div role="radiogroup" aria-label="카메라 고르기" className="flex gap-3">
      {(Object.keys(CAMERA_SKINS) as CameraSkin[]).map((s) => (
        <button key={s} role="radio" aria-checked={value === s} onClick={() => onChange(s)} className="w-14 text-center text-[12px]">
          <span className={cx("bead mx-auto size-11", value === s && "is-on")} style={{ background: CAMERA_SKINS[s].dot }} />
          <span className={cx("mt-1.5 block", value === s ? "font-bold" : "text-sub")}>{CAMERA_SKINS[s].label}</span>
        </button>
      ))}
    </div>
  );
}

export type PadKey = { label: string; icon: ReactNode; href?: string; onClick?: () => void; on?: boolean };
type Slide<T> = { label: string; value: T; options: { id: T; label: ReactNode; name?: string }[]; onChange: (v: T) => void };

/** 홈을 따라 손잡이가 옮겨 가는 고르기 */
export function Slot<T extends string | number>({ label, value, options, onChange, disabled, caps, className }: Slide<T> & { disabled?: boolean; /** 홈 대신 키캡으로 */ caps?: boolean; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cx(caps ? "flex gap-1" : "slot", className)}>
      {options.map((o) => (
        <button key={o.id} role="radio" aria-label={typeof o.label === "string" ? undefined : o.name} aria-checked={value === o.id} disabled={disabled} onClick={() => onChange(o.id)} className={cx(caps && "key key-sm pm-cap", caps && value === o.id && "grad-primary key-down")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** to 가 있으면 학생증 · 포카에 넣을 사진을 찍는 중: 탭 대신 돌아가기만 */
export function BoothHeader({ current, to }: { current: string; to?: ShotFor | null }) {
  const router = useRouter();
  if (to)
    return (
      <header className="pt-safe flex items-center">
        <button aria-label="뒤로" onClick={() => goBack(router, SHOT_FOR[to].path)} className="-ml-3 flex size-11 items-center justify-center">
          <IconBack />
        </button>
        <h1 className="my-1.5 flex h-[46px] flex-1 items-center justify-center text-[17px] font-bold">{SHOT_FOR[to].name}에 넣을 사진 찍기</h1>
        <span className="w-8" />
      </header>
    );
  return (
    <header className="pt-safe flex items-center">
      <button aria-label="뒤로" onClick={() => goBack(router, "/home")} className="-ml-3 flex size-11 shrink-0 items-center justify-center">
        <IconBack />
      </button>
      <BoothTabs current={current} className="my-1.5" />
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
  onFlip,
  left,
  right,
  slide,
  turn,
  rail,
  paper,
  osd,
  children,
}: {
  /** 몸체 색. id 는 증명사진 기계 */
  skin: CameraSkin | "id";
  /** 찍히는 사진의 가로 ÷ 세로 */
  aspect: number;
  shooting: boolean;
  ready: boolean;
  shutterLabel: string;
  onShutter: () => void;
  onFlip: () => void;
  /** 셔터 양옆 단추 */
  left: PadKey[];
  right: PadKey[];
  slide: Slide<T>;
  /** 세로 · 가로 */
  turn?: { value: "tall" | "wide"; onChange: (v: "tall" | "wide") => void };
  /** 화면 옆이나 아래에서 고르는 줄. head 는 넘겨도 그대로 있음 */
  rail?: { head?: ReactNode; list: ReactNode };
  /** 사진 둘레로 보이는 종이 무늬 */
  paper?: string;
  /** 화면 위 글자 */
  osd: ReactNode;
  children: ReactNode;
}) {
  const puri = skin === "puri";
  const key = (k: PadKey) => {
    const body = (
      <>
        <i>{k.icon}</i>
        {k.label}
      </>
    );
    const cls = puri ? cx("key", k.on && "key-on") : cx("pm-key", k.on && "is-on");
    return k.href && !shooting ? (
      <Link key={k.label} href={k.href} className={cls}>
        {body}
      </Link>
    ) : (
      <button key={k.label} className={cls} disabled={shooting} onClick={() => (vibrate(10), k.onClick?.())}>
        {body}
      </button>
    );
  };
  return (
    <div className="pm" data-skin={skin} data-shooting={shooting || undefined} data-turn={aspect > 1 ? "wide" : "tall"}>
      <div className="pm-lcd">
        <div className="pm-fit">
          <div className="pm-photo" style={{ width: `min(100cqw, (100cqh - var(--edge) * 2) * ${paper ? 1 / (0.92 / aspect + 0.08) : aspect} + var(--edge) * 2)` }}>
            <div className={cx(paper && "pm-paper")} style={{ backgroundImage: paper && `url(${paper})` }}>
              {children}
            </div>
            <div className="pm-osd">
              {osd}
              {!shooting && (
                <button aria-label="앞뒤 카메라 바꾸기" onClick={() => (vibrate(10), onFlip())} className="absolute top-0 right-0 flex size-12 items-center justify-center">
                  <span className="flex size-9 items-center justify-center rounded-full bg-[#000]/45">
                    <IconFlip />
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
        {rail && (
          <div className="pm-side">
            {rail.head}
            <div className="pm-rail">{rail.list}</div>
          </div>
        )}
      </div>
      <div className="pm-desk">
        <div className={cx("flex", puri ? "gap-1" : "gap-2")}>
          {turn && (
            <Slot
              label="사진 방향"
              caps={puri}
              className="w-[26%]"
              disabled={shooting}
              value={turn.value}
              options={[
                { id: "tall", name: "세로", label: <i className="pm-turn" data-turn="tall" /> },
                { id: "wide", name: "가로", label: <i className="pm-turn" data-turn="wide" /> },
              ]}
              onChange={turn.onChange}
            />
          )}
          <Slot {...slide} caps={puri} disabled={shooting} className="flex-1" />
        </div>
        <div className="pm-pad">
          <div>{left.map(key)}</div>
          <button aria-label={shutterLabel} onClick={onShutter} disabled={shooting || !ready} className="pm-shutter" />
          <div>{right.map(key)}</div>
        </div>
      </div>
    </div>
  );
}
