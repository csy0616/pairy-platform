"use client";

// 다이어리 BGM: 종이 위쪽에 놓인 플레이어(모양은 고를 수 있음)와 노래 적기. 트는 일은 BgmDock 이 함

import { useState } from "react";
import { BGM_MAX, findUrl, sourceOf, trackName, type Track } from "@/lib/bgm";
import { SKINS, setBgmLook, useBgmLook, type SkinId } from "@/lib/bgm-store";
import { Bars, Marquee, Mp3 } from "@/components/Mp3";
import { PenLine } from "@/components/PenLine";
import { IconClose } from "@/components/icons";
import { Button, Sheet, cx } from "@/components/ui";

/** 물건 그림: 도는 것만 따로 돎 */
function Disc({ skin, on }: { skin: "lp" | "cd" | "tape"; on: boolean }) {
  const spin = on || undefined;
  /* eslint-disable @next/next/no-img-element */
  if (skin === "tape")
    return (
      <span className="bgm-tape">
        <img src="/stickers/cassette.webp" alt="" className="w-full" />
        <i data-on={spin} />
        <i data-on={spin} />
      </span>
    );
  return (
    <span className={skin === "lp" ? "bgm-lp" : "bgm-cd"}>
      <img src={skin === "lp" ? "/stickers/vinyl.webp" : "/bgm/cd.webp"} alt="" className="w-full" />
      {skin === "lp" ? <i data-on={spin} /> : <img src="/bgm/cd-print.webp" alt="" className="bgm-print" data-on={spin} />}
      {skin === "lp" && <img src="/bgm/arm.webp" alt="" className="bgm-arm" data-on={spin} />}
    </span>
  );
  /* eslint-enable @next/next/no-img-element */
}

/** 종이에 놓인 플레이어. onClick 이 없으면 보기만 (모아보기) */
export function BgmBar({ bgm, now, playing, onClick, skin: want }: { bgm: Track[]; now: number; playing: boolean; onClick?: () => void; /** 고르는 화면의 미리보기 */ skin?: SkinId }) {
  const { skin: mine, shell } = useBgmLook();
  const skin = want ?? mine;
  if (!bgm.length)
    return onClick ? (
      <button onClick={onClick} className="ml-auto h-[8cqw] rounded-full border border-dashed border-[#d5ccd3] px-[3.4cqw] text-[3.1cqw] font-semibold text-[#8a8088]">
        ♪ BGM 넣기
      </button>
    ) : null;
  const t = bgm[now] ?? bgm[0];
  const name = trackName(t);
  const title = t.title || name;
  const body =
    skin === "mp3" ? (
      <Mp3 shell={shell} on={playing} className="w-[57cqw]">
        <span className="mp3-view" data-paper="">
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-[1.1cqw]">
            <Marquee text={name} />
            <Bars on={playing} n={10} />
          </span>
        </span>
      </Mp3>
    ) : skin === "hand" ? (
      <span className="bgm-hand">
        ♪ {name}
        <PenLine className="absolute inset-x-0 -bottom-[1.6cqw] h-[2cqw] w-full text-[#ff5fa0]" />
      </span>
    ) : skin === "pill" ? (
      <span className="bgm-bar">
        <Bars on={playing} n={4} />
        <span className="min-w-0 flex-1 truncate text-left">{name}</span>
        <span className="shrink-0">{playing ? "■" : "▶"}</span>
      </span>
    ) : (
      <span className="bgm-thing">
        <Disc skin={skin} on={playing} />
        <span className="min-w-0 text-left leading-[1.15]">
          <span className="block truncate text-[3.3cqw] font-bold">{title}</span>
          {t.artist && <span className="block truncate text-[2.7cqw] text-[#8a8088]">{t.artist}</span>}
          <Bars on={playing} n={7} />
        </span>
      </span>
    );
  return onClick ? (
    <button aria-label={`BGM ${name} ${playing ? "멈추기" : "틀기"}`} onClick={onClick} className="ml-auto min-w-0">
      {body}
    </button>
  ) : (
    <span className="ml-auto min-w-0">{body}</span>
  );
}

const SAMPLE: Track[] = [{ title: "좋아하는 노래", artist: "페어리", url: "" }];
/** 플레이어 모양 고르기 */
function SkinPicker({ bgm }: { bgm: Track[] }) {
  const { skin } = useBgmLook();
  return (
    <div role="radiogroup" aria-label="플레이어 모양" className="-mx-5 mb-4 flex gap-2.5 overflow-x-auto px-5 py-1.5 [scrollbar-width:none]">
      {(Object.keys(SKINS) as SkinId[]).map((id) => (
        <button key={id} role="radio" aria-checked={skin === id} onClick={() => setBgmLook({ skin: id })} className="w-[172px] shrink-0 text-center text-[13px]">
          <span className={cx("tile flex h-[88px] items-center justify-center overflow-hidden bg-[#fff] text-[#1f1a22] [container-type:normal]", skin === id && "is-on")}>
            <span aria-hidden inert className="flex w-[270px] shrink-0 justify-center [container-type:inline-size] [&>*]:m-0!">
              <BgmBar bgm={bgm.length ? bgm : SAMPLE} now={0} playing={skin === id} skin={id} />
            </span>
          </span>
          <span className={cx("mt-1.5 block", skin === id ? "font-bold" : "text-sub")}>{SKINS[id]}</span>
        </button>
      ))}
    </div>
  );
}

export function BgmSheet({ open, bgm, onChange, onClose }: { open: boolean; bgm: Track[]; onChange: (l: Track[]) => void; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <Form bgm={bgm} onChange={onChange} onClose={onClose} />
    </Sheet>
  );
}

function Form({ bgm, onChange, onClose }: { bgm: Track[]; onChange: (l: Track[]) => void; onClose: () => void }) {
  const [link, setLink] = useState("");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const url = findUrl(link);
  const s = sourceOf(url);
  const bad = !!link.trim() && !s;
  const full = bgm.length >= BGM_MAX;
  const ready = !full && !bad && (!!title.trim() || !!s);
  const list = () => (ready ? [...bgm, { title: title.trim(), artist: artist.trim(), url: s ? url : "" }] : bgm);
  const add = () => {
    onChange(list());
    setLink("");
    setTitle("");
    setArtist("");
  };
  const field = "field h-12 w-full min-w-0 px-1 text-[16px] outline-none";
  return (
    <div className="pb-2">
      <h3 className="text-[20px] font-bold">이 날의 BGM</h3>
      <p className="mt-1 mb-4 text-[14px] text-sub">노래를 넣어 두면 나중에 이 날을 열어서 다시 들을 수 있어요</p>
      <SkinPicker bgm={bgm} />
      {bgm.length > 0 && (
        <ol className="mb-4 space-y-1">
          {bgm.map((t, i) => (
            <li key={i} className="flex min-h-11 items-center gap-2 rounded-[4px] bg-ink/5 pl-3.5 text-[14px]">
              <span className="min-w-0 flex-1 truncate font-semibold">{trackName(t)}</span>
              <span className="shrink-0 text-[12px] text-sub">{t.url ? sourceOf(t.url)?.name : "제목만"}</span>
              {i > 0 && (
                <button aria-label={`${trackName(t)} 위로`} onClick={() => onChange(bgm.map((x, k) => (k === i - 1 ? t : k === i ? bgm[i - 1] : x)))} className="size-10 shrink-0">
                  ↑
                </button>
              )}
              <button aria-label={`${trackName(t)} 빼기`} onClick={() => onChange(bgm.filter((_, k) => k !== i))} className="flex size-10 shrink-0 items-center justify-center">
                <IconClose size={16} />
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="space-y-2">
        <input aria-label="음악 링크" inputMode="url" autoCapitalize="none" placeholder="노래나 플리 링크 붙여넣기" value={link} onChange={(e) => setLink(e.target.value)} className={field} />
        <div className="grid grid-cols-2 gap-2">
          <input aria-label="노래 제목" placeholder="제목" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
          <input aria-label="가수" placeholder="가수" maxLength={40} value={artist} onChange={(e) => setArtist(e.target.value)} className={field} />
        </div>
      </div>
      <p aria-live="polite" className="mt-2 min-h-5 px-1 text-[12px] text-sub">
        {full ? `${BGM_MAX}곡까지 넣을 수 있어요` : bad ? "링크를 다시 확인해 주세요" : s ? (s.embed ? `${s.name} · 앱 안에서 바로 틀어요` : `${s.name} · 링크로 열려요`) : "유튜브 · 스포티파이 · 애플 뮤직은 바로 재생돼요. 링크 없이 제목만 적어도 돼요"}
      </p>
      <div className="mt-3 flex gap-2">
        <Button variant="glass" className="flex-1" disabled={!ready} onClick={add}>
          더 넣기
        </Button>
        <Button
          className="flex-1"
          disabled={bad}
          onClick={() => {
            if (ready) onChange(list());
            onClose();
          }}
        >
          완료
        </Button>
      </div>
    </div>
  );
}
