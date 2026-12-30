"use client";

// 듣는 중인 BGM. 어느 화면에 가도 아래에 MP3 가 떠 있고, 목록 단추를 누르면 영상과 플리가 펼쳐짐
//   플레이어(iframe)는 자리를 옮기면 처음부터 다시 틀어져서, 늘 한곳에 두고 크기만 바꿈

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { sourceOf, trackName } from "@/lib/bgm";
import { SHELLS, hear, holdFrame, listen, nextBgm, pauseBgm, playBgm, stopBgm, toggleBgm, useBgmLook, usePlaying, setBgmLook, type Playing, type ShellId } from "@/lib/bgm-store";
import { kstDate } from "@/lib/date";
import { vibrate } from "@/lib/device";
import { useKeyring } from "@/lib/keyring-store";
import { useNavShown } from "./BottomNav";
import { BgmClock, BgmDeck } from "./BgmDeck";
import { Bars, Marquee, Mp3 } from "./Mp3";
import { IconClose } from "./icons";
import { cx, useToast } from "./ui";

export function BgmDock() {
  const now = usePlaying();
  return now ? <Dock now={now} /> : null;
}

function Dock({ now }: { now: Playing }) {
  const path = usePathname() ?? "";
  const nav = useNavShown();
  const { shell } = useBgmLook();
  const { keyring } = useKeyring();
  const toast = useToast();
  const from = useRef<number | null>(null); // 아래로 쓸어내리면 꺼짐
  const [open, setOpen] = useState(false);
  const urgent = path.startsWith("/fall"); // 급할 때는 비켜 줌
  const t = now.list[now.at];
  const s = sourceOf(t.url);

  useEffect(() => {
    if (urgent) pauseBgm();
  }, [urgent]);
  useEffect(() => {
    const on = (e: MessageEvent) => e.origin === "https://www.youtube-nocookie.com" && hear(e.data);
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, []);
  // 유튜브가 대답할 때까지 말을 걺
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => (listen() || ++n > 60) && clearInterval(t), 400);
    return () => clearInterval(t);
  }, [now.run]);
  // 화면마다 아래에 이만큼 자리를 비움
  useEffect(() => {
    const css = document.documentElement.style;
    css.setProperty("--dock", urgent ? "0px" : "84px");
    return () => void css.removeProperty("--dock");
  }, [urgent]);

  const tap = (f: () => void) => () => {
    vibrate(10);
    f();
  };
  /** 어느 화면에서든 끄기 */
  const off = () => {
    vibrate(10);
    stopBgm();
    toast("BGM을 껐어요");
  };
  return (
    <section aria-label="듣는 중인 BGM" hidden={urgent} className="bgm-dock" data-open={open || undefined} data-nav={nav || undefined}>
      {open && (
        <div className="bgm-panel">
          <div className="bgm-scroll">
          <header className="flex items-center gap-1">
            <Link href={now.day === kstDate() ? "/binder/diary" : `/binder/diary?d=${now.day}`} onClick={() => setOpen(false)} className="flex min-h-11 min-w-0 flex-1 items-center text-[15px] font-bold">
              {Number(now.day.slice(5, 7))}월 {Number(now.day.slice(8))}일의 BGM
            </Link>
            <span role="radiogroup" aria-label="MP3 색" className="flex">
              {(Object.keys(SHELLS) as ShellId[]).map((id) => (
                <button key={id} role="radio" aria-label={SHELLS[id][0]} aria-checked={shell === id} onClick={() => setBgmLook({ shell: id })} className="flex h-11 w-8 items-center justify-center">
                  <span className={cx("size-5 rounded-full ring-1 ring-ink/15", shell === id && "outline-2 outline-offset-2 outline-(--t-accent)")} style={{ background: SHELLS[id][2] }} />
                </button>
              ))}
            </span>
            <button aria-label="접기" onClick={() => setOpen(false)} className="-mr-2 flex size-11 items-center justify-center">
              <IconClose size={14} />
            </button>
          </header>
          {s?.name.startsWith("유튜브") ? <BgmDeck on={now.on} /> : <p className="px-1 py-2 text-[13px] text-sub break-keep">듣는 위치는 아래 {s?.name} 플레이어에서 옮길 수 있어요</p>}
          <ol className="bgm-list">
            {now.list.map((x, i) => {
              const src = sourceOf(x.url);
              const on = i === now.at;
              const row = (
                <>
                  <span className="w-5 shrink-0 text-center">{on ? <Bars on={now.on} n={3} /> : i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{trackName(x)}</span>
                  {!src?.embed && <span className="shrink-0 text-[11px]">{src ? `${src.name}에서 열기` : "제목만"}</span>}
                </>
              );
              return (
                <li key={i} data-on={on || undefined}>
                  {src?.embed ? (
                    <button aria-current={on || undefined} onClick={tap(() => (on ? toggleBgm() : playBgm(now.day, now.list, i, 1, "next")))}>
                      {row}
                    </button>
                  ) : src ? (
                    <a href={x.url} target="_blank" rel="noopener noreferrer">
                      {row}
                    </a>
                  ) : (
                    <span>{row}</span>
                  )}
                </li>
              );
            })}
          </ol>
          <div className="mt-2 flex gap-2">
            <a href={t.url} target="_blank" rel="noopener noreferrer" className="key key-sm flex h-11 flex-1 items-center justify-center text-[13px] font-semibold">
              {s?.name}에서 열기
            </a>
            <button onClick={off} className="key key-sm h-11 flex-1 text-[13px] font-semibold">
              그만 듣기
            </button>
          </div>
          </div>
          <div aria-hidden className="bgm-room" />
        </div>
      )}
      <div
        className="mp3-hold"
        onTouchStart={(e) => (from.current = open ? null : e.touches[0].clientY)}
        onTouchMove={(e) => {
          if (from.current === null) return;
          e.currentTarget.style.transform = `translateY(${Math.max(0, e.touches[0].clientY - from.current)}px)`;
        }}
        onTouchEnd={(e) => {
          const far = from.current !== null && e.changedTouches[0].clientY - from.current > 44;
          from.current = null;
          e.currentTarget.style.transform = "";
          if (far) off();
        }}
      >
        <Mp3
          shell={shell}
          on={now.on}
          acts={{
            heart: { label: now.on ? "멈추기" : "틀기", onClick: tap(toggleBgm) },
            next: { label: "다음 노래", onClick: tap(() => nextBgm()) },
            list: { label: open ? "접기" : "영상과 플리 보기", onClick: tap(() => setOpen(!open)), pressed: open },
          }}
        >
          <span className="mp3-view" data-open={open || undefined}>
            {open && <i aria-hidden className="mp3-fairy" data-on={now.on || undefined} style={{ backgroundImage: `url(/keyring/${keyring}-fairy.png)` }} />}
            <span className="flex min-w-0 flex-1 flex-col justify-center gap-[5px]">
              <Marquee text={trackName(t)} />
              <span className="flex items-end gap-2">
                <Bars on={now.on} n={open ? 12 : 7} />
                <BgmClock key={now.at} fallback={`${now.at + 1}/${now.list.length}`} />
              </span>
            </span>
          </span>
        </Mp3>
        {!open && (
          <button aria-label="BGM 끄기" onClick={off} className="mp3-off">
            <span>
              <IconClose size={6.5} />
            </span>
          </button>
        )}
        {(now.on || s?.name.startsWith("유튜브")) && (
          <span className="bgm-video" data-open={open || undefined}>
            <iframe key={now.run} ref={holdFrame} src={now.src} title={trackName(t)} onLoad={listen} allow="autoplay; encrypted-media; fullscreen; clipboard-write" referrerPolicy="strict-origin-when-cross-origin" tabIndex={open ? 0 : -1} />
          </span>
        )}
      </div>
    </section>
  );
}
