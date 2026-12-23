"use client";

// 다이어리 BGM: 종이 위쪽의 작은 플레이어, 아래에서 재생되는 칸, 노래 적기

import { useState } from "react";
import { BGM_MAX, findUrl, playUrl, sourceOf, trackName, type Track } from "@/lib/bgm";
import { IconClose } from "@/components/icons";
import { Button, Sheet, cx } from "@/components/ui";

const Eq = ({ on }: { on: boolean }) => (
  <span aria-hidden className="bgm-eq" data-on={on || undefined}>
    <i />
    <i />
    <i />
    <i />
  </span>
);

/** 종이에 붙는 작은 플레이어. onClick 이 없으면 보기만 (모아보기) */
export function BgmBar({ bgm, now, playing, onClick }: { bgm: Track[]; now: number; playing: boolean; onClick?: () => void }) {
  if (!bgm.length)
    return onClick ? (
      <button onClick={onClick} className="ml-auto h-[8cqw] rounded-full border border-dashed border-[#d5ccd3] px-[3.4cqw] text-[3.1cqw] font-semibold text-[#8a8088]">
        ♪ BGM 넣기
      </button>
    ) : null;
  const t = bgm[now] ?? bgm[0];
  const body = (
    <>
      <Eq on={playing} />
      <span className="min-w-0 flex-1 truncate text-left">{trackName(t)}</span>
      {bgm.length > 1 && <span className="shrink-0 opacity-60 tabular-nums">{Math.min(now, bgm.length - 1) + 1}/{bgm.length}</span>}
      <span aria-hidden className="shrink-0">{playing ? "■" : "▶"}</span>
    </>
  );
  const cls = "bgm-bar ml-auto";
  return onClick ? (
    <button aria-label={`BGM ${trackName(t)} ${playing ? "끄기" : "틀기"}`} onClick={onClick} className={cls}>
      {body}
    </button>
  ) : (
    <span className={cls}>{body}</span>
  );
}

/** 종이 아래: 틀고 있는 노래와 그날의 플리 */
export function BgmPlayer({ bgm, now, onPick, onClose, onEdit }: { bgm: Track[]; now: number; onPick: (i: number) => void; onClose: () => void; onEdit: () => void }) {
  const t = bgm[now];
  if (!t) return null;
  const s = sourceOf(t.url);
  const src = playUrl(bgm, now);
  return (
    <section aria-label="BGM" className="glass mt-4 rounded-[4px] p-3">
      {src && s ? (
        <iframe key={src} src={src} title={trackName(t)} height={s.height} allow="autoplay; encrypted-media; fullscreen; clipboard-write" referrerPolicy="strict-origin-when-cross-origin" className="block w-full rounded-[4px] border-0 bg-ink/5" />
      ) : (
        <p className="px-1 py-2 text-[14px]">
          <b>{trackName(t)}</b>
          <span className="mt-0.5 block text-[13px] text-sub">{t.url ? "이 서비스는 앱 안에서 틀 수 없어서 링크로 열어요" : "링크를 넣으면 여기서 바로 들을 수 있어요"}</span>
        </p>
      )}
      {bgm.length > 1 && (
        <ol className="mt-2">
          {bgm.map((x, i) => (
            <li key={i}>
              <button aria-current={i === now || undefined} onClick={() => onPick(i)} className={cx("flex min-h-10 w-full items-center gap-2.5 rounded-[10px] px-2 text-left text-[14px]", i === now ? "bg-ink/6 font-bold" : "text-sub")}>
                <span className="w-5 shrink-0 text-center text-[12px] tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{trackName(x)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-2 flex gap-2">
        {t.url && (
          <a href={t.url} target="_blank" rel="noopener noreferrer" className="key key-sm flex h-11 flex-1 items-center justify-center  text-[13px] font-semibold">
            {s?.name}에서 열기
          </a>
        )}
        <button onClick={onEdit} className="key key-sm h-11 flex-1  text-[13px] font-semibold">
          노래 고치기
        </button>
        <button onClick={onClose} className="key key-sm h-11 flex-1  text-[13px] font-semibold">
          끄기
        </button>
      </div>
    </section>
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
        {full ? `${BGM_MAX}곡까지 넣을 수 있어요` : bad ? "링크를 다시 확인해 주세요" : s ? (s.embed ? `${s.name} · 다이어리 안에서 바로 틀어요` : `${s.name} · 링크로 열려요`) : "유튜브 · 스포티파이 · 애플 뮤직은 바로 재생돼요. 링크 없이 제목만 적어도 돼요"}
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
