"use client";

// BGM 조절: 끌어서 옮기는 막대, 10초 앞뒤, 구간 반복, 한 곡 · 전체 반복, 섞어 듣기
//   유튜브만 됨. 다른 곳은 밖에서 조절할 수 없어서 그쪽 플레이어를 씀

import { useState, type CSSProperties, type ReactNode } from "react";
import { clockOf, type Repeat } from "@/lib/bgm";
import { loopBgm, nextBgm, seekBgm, setBgmLook, toggleBgm, useBgmLook, usePos } from "@/lib/bgm-store";
import { vibrate } from "@/lib/device";
import { IconNext, IconPause, IconPlay, IconPrev, IconRepeat, IconShuffle } from "./icons";
import { cx } from "./ui";

const NEXT: Record<Repeat, Repeat> = { all: "one", one: "off", off: "all" };
const SAY: Record<Repeat, string> = { all: "전체 반복", one: "한 곡 반복", off: "반복 안 함" };

function Key({ label, on, onClick, big, children }: { label: string; on?: boolean; onClick: () => void; big?: boolean; children: ReactNode }) {
  return (
    <button
      aria-label={label}
      aria-pressed={on}
      onClick={() => {
        vibrate(10);
        onClick();
      }}
      className={cx("bgm-key", big && "is-big", on === false && "is-dim")}
    >
      {children}
    </button>
  );
}

export function BgmDeck({ on }: { on: boolean }) {
  const { t, d, loop } = usePos();
  const { repeat, shuffle } = useBgmLook();
  const [drag, setDrag] = useState<number | null>(null); // 끄는 동안은 손가락을 따라감
  const at = drag ?? Math.min(t, d);
  const pct = (v: number) => `${d ? (v / d) * 100 : 0}%`;
  const drop = () => {
    if (drag === null) return;
    seekBgm(drag);
    setDrag(null);
  };
  return (
    <div className="bgm-deck">
      <div className="bgm-seek" style={{ "--at": pct(at) } as CSSProperties}>
        <i aria-hidden className="bgm-rail">
          <i style={{ width: pct(at) }} />
          {loop && <b style={{ left: pct(loop.from), width: loop.to === null ? 3 : pct(loop.to - loop.from) }} />}
        </i>
        <i aria-hidden className="bgm-knob" data-drag={drag !== null || undefined}>
          {drag !== null && <span>{clockOf(drag)}</span>}
        </i>
        <input
          type="range"
          aria-label="재생 위치"
          aria-valuetext={`${clockOf(at)} / ${clockOf(d)}`}
          min={0}
          max={Math.max(1, d)}
          step={1}
          value={at}
          disabled={!d}
          onChange={(e) => setDrag(Number(e.target.value))}
          onPointerUp={drop}
          onPointerCancel={() => setDrag(null)}
          onKeyUp={drop}
          onBlur={drop}
        />
      </div>
      <div className="flex items-center justify-between text-[13px] leading-none tabular-nums">
        <span className="w-14">{clockOf(at)}</span>
        <button
          disabled={!d}
          onClick={() => {
            vibrate(10);
            loopBgm();
          }}
          className="bgm-ab"
          data-on={loop ? "" : undefined}
        >
          {!loop ? "구간 반복" : loop.to === null ? `${clockOf(loop.from)}부터, 여기까지` : `${clockOf(loop.from)}~${clockOf(loop.to)} 반복 중 ×`}
        </button>
        <span className="w-14 text-right">{d ? clockOf(d) : "-:--"}</span>
      </div>
      <div className="flex items-center justify-between">
        <Key label="섞어 듣기" on={shuffle} onClick={() => setBgmLook({ shuffle: !shuffle })}>
          <IconShuffle size={19.5} />
        </Key>
        <Key label="앞 노래" onClick={() => nextBgm(-1)}>
          <IconPrev size={19.5} />
        </Key>
        <Key label="10초 뒤로" onClick={() => seekBgm(t - 10)}>
          <span className="text-[14px]">-10</span>
        </Key>
        <Key label={on ? "멈추기" : "틀기"} big onClick={toggleBgm}>
          {on ? <IconPause size={19.5} /> : <IconPlay size={19.5} />}
        </Key>
        <Key label="10초 앞으로" onClick={() => seekBgm(t + 10)}>
          <span className="text-[14px]">+10</span>
        </Key>
        <Key label="다음 노래" onClick={() => nextBgm()}>
          <IconNext size={19.5} />
        </Key>
        <Key label={SAY[repeat]} on={repeat !== "off"} onClick={() => setBgmLook({ repeat: NEXT[repeat] })}>
          <IconRepeat size={19.5} />
          {repeat === "one" && <b className="absolute text-[10px] leading-none">1</b>}
        </Key>
      </div>
      <p aria-live="polite" className="sr-only">
        {SAY[repeat]}
      </p>
    </div>
  );
}

/** 접힌 액정에 보이는 시각과 진행 줄 */
export function BgmClock({ fallback }: { fallback: string }) {
  const { t, d } = usePos();
  return (
    <>
      <span className="text-[10px] leading-none tabular-nums">{d ? clockOf(t) : fallback}</span>
      {d > 0 && <i aria-hidden className="mp3-went" style={{ width: `${Math.min(100, (t / d) * 100)}%` }} />}
    </>
  );
}
