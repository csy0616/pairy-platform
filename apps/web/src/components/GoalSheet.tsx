"use client";

// 오늘의 목표와 추천 음악 적기 -> 영수증에 찍힘

import { useState } from "react";
import { GOALS_MAX, GOAL_NAME_MAX, SONG_MAX, type DayGoal, type DayLog } from "@/lib/types";
import { doneRate } from "@/lib/receipt";
import { IconClose } from "@/components/icons";
import { Button, Sheet, cx } from "@/components/ui";

const IDEAS = ["공부", "독서", "운동", "과제", "영어", "물 마시기", "일찍 자기", "방 정리"];

type Props = { open: boolean; first: DayLog; /** 오늘 다이어리의 BGM */ songs: string[]; saving: boolean; onClose: () => void; onSave: (log: DayLog) => void };

export function GoalSheet(p: Props) {
  return (
    <Sheet open={p.open} onClose={p.onClose}>
      <Body {...p} />
    </Sheet>
  );
}

function Body({ first, songs, saving, onSave }: Props) {
  const [rows, setRows] = useState(() => first.goals.map((g, id) => ({ ...g, id })));
  const [next, setNext] = useState(first.goals.length);
  const [song, setSong] = useState(first.song);
  const full = rows.length >= GOALS_MAX;
  const add = (name: string) => {
    setRows([...rows, { id: next, name, percent: 0 }]);
    setNext(next + 1);
  };
  const edit = (id: number, g: Partial<DayGoal>) => setRows(rows.map((r) => (r.id === id ? { ...r, ...g } : r)));
  const goals = rows.map(({ name, percent }) => ({ name: name.trim(), percent })).filter((g) => g.name);
  const done = doneRate(goals);
  return (
    <div className="pb-2">
      <div className="flex items-end justify-between">
        <h3 className="text-[22px] font-bold">오늘의 목표</h3>
        {done !== null && (
          <p className="text-[13px] text-sub">
            평균 <b className="num text-[24px] leading-none font-normal text-ink">{done}%</b>
          </p>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {IDEAS.filter((i) => !rows.some((r) => r.name.trim() === i)).map((i) => (
          <button key={i} disabled={full} onClick={() => add(i)} className="key key-sm h-11 px-3.5 text-[14px] font-semibold disabled:opacity-40">
            {i}
          </button>
        ))}
        <button disabled={full} onClick={() => add("")} className="key key-sm h-11 px-3.5 text-[14px] font-semibold disabled:opacity-40">
          직접 쓰기
        </button>
      </div>
      <ul className="mt-4 max-h-[34dvh] overflow-y-auto">
        {rows.map((r) => (
          <li key={r.id} className="border-b border-ink/12 py-2 last:border-0">
            <div className="flex items-center gap-2">
              <input aria-label="목표 이름" autoFocus={!r.name} value={r.name} maxLength={GOAL_NAME_MAX} placeholder="무엇을 할까요?" onChange={(e) => edit(r.id, { name: e.target.value })} className="h-11 min-w-0 flex-1 bg-transparent text-[16px] font-semibold outline-none" />
              <span className={cx("num text-[22px]", !r.percent && "text-sub")}>{r.percent}%</span>
              <button aria-label={`${r.name || "목표"} 빼기`} onClick={() => setRows(rows.filter((x) => x.id !== r.id))} className="-mr-2 flex size-11 items-center justify-center text-sub">
                <IconClose size={14} />
              </button>
            </div>
            <input type="range" aria-label={`${r.name || "목표"} 달성률`} min={0} max={100} step={5} value={r.percent} onChange={(e) => edit(r.id, { percent: Number(e.target.value) })} className="h-9 w-full accent-(--t-accent)" />
          </li>
        ))}
        {!rows.length && <li className="py-5 text-center text-[14px] text-sub">위에서 고르거나 직접 써 보세요. 여섯 개까지 돼요</li>}
      </ul>
      <label className="mt-4 block">
        <span className="text-[15px] font-semibold">추천 음악</span>
        <input value={song} maxLength={SONG_MAX} placeholder={songs[0] ?? "첫눈 - 페어리"} onChange={(e) => setSong(e.target.value)} className="field mt-1 h-12 w-full px-1 text-[16px] outline-none" />
      </label>
      {songs.length > 0 && (
        <div className="mt-2.5">
          <p className="text-[13px] text-sub break-keep">비워 두면 오늘 다이어리의 BGM이 찍혀요</p>
          <div className="-mx-5 mt-2 flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
            {songs.map((s) => (
              <button key={s} aria-pressed={song.trim() === s} onClick={() => setSong(song.trim() === s ? "" : s)} className={cx("key-sm h-11 max-w-[220px] shrink-0 truncate px-3.5 text-[14px] font-semibold", song.trim() === s ? "grad-primary key-down" : "key")}>
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
      <Button className="mt-5" loading={saving} onClick={() => onSave({ goals, song: song.trim() })}>
        영수증에 찍기
      </Button>
    </div>
  );
}
