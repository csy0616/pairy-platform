"use client";

// 메모 · 폴더 고르고 쓰기 (다이어리 · 스티커북)

import { kstDate } from "@/lib/date";
import { useState } from "react";
import { MEMOS, MEMO_TEXT_MAX, MEMO_TITLE_MAX, MEMO_TRAY, checkRows, toggleRow, type Memo, type MemoId } from "@/lib/memo";
import { Button, Sheet, cx } from "@/components/ui";
import { MemoView } from "./PaperCanvas";
import { TintDots } from "./Pickers";

type Props = { open: boolean; /** 고치는 중인 것 */ first: Memo | null; onClose: () => void; onDone: (m: Memo) => void };

export function MemoSheet(p: Props) {
  return (
    <Sheet open={p.open} onClose={p.onClose}>
      <Body {...p} />
    </Sheet>
  );
}

/** 달력을 고르면 이번 달로 시작 */
const today = () => kstDate().slice(5).split("-").map(Number).join(".");
/** 고르면 제목이 채워지는 것들 */
const START: Partial<Record<MemoId, () => string>> = { calendar: () => thisMonth(), dayzoom: () => today() };
const thisMonth = () => kstDate().slice(0, 7).replace("-0", ".").replace("-", ".");
const HINT: Partial<Record<MemoId, string>> = {
  calendar: "제목에 2027.1 처럼 달을 쓰고, 내용에 14 지우 생일 처럼 날짜로 시작해 적으면 동그라미가 쳐져요",
  shop: "한 줄에 하나씩. 떡볶이 4,500 처럼 숫자로 끝내면 값으로 더해 줘요",
  playlist: "한 줄에 한 곡. 첫눈 - 페어리 3:13 처럼 시간을 붙이면 모두 더해 줘요",
  diner: "떡볶이 4,500 처럼 숫자로 끝내면 값으로 더해 줘요",
  tearoff: "한 줄에 하나씩 쓰면 쪽지마다 들어가요",
  dayzoom: "제목에 12.25 처럼 날짜를 쓰면 요일까지 맞춰 그려요",
  calculator: "제목과 내용이 화면에 한 줄씩 나와요",
  switches: "한 줄에 하나씩 쓰고, 아래에서 눌러 켜고 꺼요",
  basket: "바구니를 붙이고 그 위에 스티커나 사진을 올려 담아 보세요",
  player: "제목에 곡 이름, 내용에 가수를 적어 보세요",
  award: "제목은 긴 리본에 세로로, 내용은 가운데 단추에 들어가요",
  member: "한 줄에 하나씩. 왼쪽 빈칸에는 사진을 올려 붙여 보세요",
  keycaps: "낱말마다 키 하나가 돼요. ♥ 를 쓰면 하트 키가 나와요",
  gems: "쓴 글이 큐빅으로 박혀요. 짧을수록 반짝여요. 3줄까지 돼요",
  chrome: "쓴 글이 크롬으로 바뀌어요. 영어는 필기체로 나와요. 3줄까지 돼요",
  library: "빌려 간 것, 못 받은 것을 한 줄에 하나씩. 반납일 도장이 찍혀요",
  vellum: "제목은 크게, 내용은 타자기 글씨로 두 겹 겹쳐 찍혀요",
  stamp: "제목은 큐빅으로 박히고, 내용은 숫자 아래에 작게 들어가요",
  tabfolder: "제목은 큐빅으로 박혀요",
  invite: "내용에 날짜와 장소를 적어 보세요",
};

function Body({ first, onDone }: Props) {
  const [m, setM] = useState<Memo>(first ? { ...first, text: first.text.trim() } : { style: "order", tint: "pink", title: "", text: "" });
  const [tab, setTab] = useState(() => Math.max(0, MEMO_TRAY.findIndex((g) => g.ids.includes(m.style))));
  const spec = MEMOS[m.style];
  const todo = m.style === "order" || m.style === "switches" ? checkRows(m.text) : [];
  const field = "field w-full px-1 text-[16px] outline-none ";
  return (
    <div className="pb-2">
      <h3 className="mb-3 text-[20px] font-bold">{first ? "고치기" : "메모, 폴더"}</h3>
      <div className="flex h-[236px] items-center justify-center rounded-[3px] bg-ink/5">
        <MemoView memo={m} width={`${Math.min(270, 212 * spec.aspect)}px`} />
      </div>
      <div role="tablist" aria-label="소품 종류" className="mt-3 flex gap-5 border-b border-ink/8">
        {MEMO_TRAY.map((g, i) => (
          <button key={g.label} role="tab" aria-selected={tab === i} onClick={() => setTab(i)} className={cx("-mb-px h-11 border-b-2 text-[14px]", tab === i ? "border-ink font-bold" : "border-transparent text-sub")}>
            {g.label}
          </button>
        ))}
      </div>
      <div className="-mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1">
        {MEMO_TRAY[tab].ids.map((id) => (
          <button key={id} aria-pressed={m.style === id} onClick={() => setM({ ...m, style: id, title: START[id]?.() ?? (START[m.style] ? "" : m.title) })} className={cx("w-[76px] shrink-0 text-center text-[11.5px]", m.style === id ? "font-bold" : "text-sub")}>
            <span className={cx("flex h-[70px] items-center justify-center rounded-[3px] bg-ink/5", m.style === id && "ring-2 ring-(--t-accent) ring-inset")}>
              <MemoView memo={{ style: id, tint: m.tint, title: START[id]?.() ?? "", text: "" }} width={`${Math.min(62, 56 * MEMOS[id].aspect)}px`} px={200} />
            </span>
            <span className="mt-1 block truncate">{MEMOS[id].label}</span>
          </button>
        ))}
      </div>
      <div className="mt-3">
        <TintDots value={m.tint} onChange={(tint) => setM({ ...m, tint })} />
      </div>
      <div className="mt-4 space-y-2">
        {spec.title && <input aria-label="제목" placeholder={m.style === "calendar" ? "2027.1" : m.style === "dayzoom" ? "12.25" : m.style === "order" ? "Today list" : "제목 (안 써도 돼요)"} value={m.title} maxLength={MEMO_TITLE_MAX} onChange={(e) => setM({ ...m, title: e.target.value })} className={`${field} h-12`} />}
        <textarea aria-label="내용" placeholder={m.style === "order" ? "할 일을 한 줄에 하나씩" : "내용 (100자까지, 비워도 돼요)"} value={m.text} maxLength={MEMO_TEXT_MAX} rows={3} onChange={(e) => setM({ ...m, text: e.target.value })} className={`${field} resize-none py-3`} />
        {todo.length > 0 && (
          <ul aria-label={m.style === "order" ? "다 한 일 체크" : "켜고 끄기"}>
            {todo.map((r, i) => (
              <li key={i}>
                <button role="checkbox" aria-checked={r.done} onClick={() => setM({ ...m, text: toggleRow(m.text, i) })} className="flex min-h-11 w-full items-center gap-3 px-1 text-left text-[15px] active:opacity-60">
                  <span className={cx("flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] text-[14px] font-bold", r.done ? "border-(--t-accent) text-(--t-accent)" : "border-ink/30")}>{r.done && "✓"}</span>
                  <span className={cx("min-w-0 truncate", r.done && m.style === "order" && "text-sub line-through")}>{r.text}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {HINT[m.style] && <p className="px-1 text-[12px] text-sub">{HINT[m.style]}</p>}
      </div>
      <Button className="mt-4" onClick={() => onDone({ ...m, title: spec.title ? m.title.trim() : "" })}>
        {first ? "고치기" : "붙이기"}
      </Button>
    </div>
  );
}
