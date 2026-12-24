"use client";

// 할 일 · 일정 · 목표 적기와 고치기

import { useState } from "react";
import { PLAN_NAME_MAX, PLAN_STEPS_MAX, type Plan, type PlanInput, type PlanKind } from "@/lib/types";
import { IconClose, IconPlus } from "@/components/icons";
import { Slot } from "@/components/booth/Digicam";
import { Button, Sheet, cx } from "@/components/ui";

const KINDS: { id: PlanKind; label: string }[] = [
  { id: "habit", label: "할 일" },
  { id: "event", label: "일정" },
  { id: "goal", label: "목표" },
];
const HINT: Record<PlanKind, string> = { habit: "고른 요일마다 나와요", event: "그날 한 번만 나와요", goal: "작은 단계로 나눠서 하나씩 해내요" };
const NAME: Record<PlanKind, string> = { habit: "물 여섯 잔 마시기", event: "치과 가기", goal: "토익 900점" };
const IDEAS = ["물 마시기", "영어 단어 20개", "책 10쪽", "스트레칭", "일기 쓰기", "일찍 자기"];
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

type Props = { open: boolean; first: Plan | null; day: string; saving: boolean; onClose: () => void; onSave: (p: PlanInput) => void; onDelete: (p: Plan) => void };
export function PlanSheet(p: Props) {
  return (
    <Sheet open={p.open} onClose={p.onClose}>
      <Body key={p.first?.id ?? "new"} {...p} />
    </Sheet>
  );
}

function Body({ first, day, saving, onSave, onDelete }: Props) {
  const [kind, setKind] = useState<PlanKind>(first?.kind ?? "habit");
  const [title, setTitle] = useState(first?.title ?? "");
  const [days, setDays] = useState<number[]>(first?.days.length ? first.days : ORDER);
  const [on, setOn] = useState(first?.day ?? "");
  const [at, setAt] = useState(first?.at ?? "");
  const [steps, setSteps] = useState(() => (first?.steps.length ? first.steps : [{ name: "", done: false }]).map((s, id) => ({ ...s, id })));
  const [next, setNext] = useState(first?.steps.length || 1);
  const named = steps.filter((s) => s.name.trim());
  const ready = !!title.trim() && (kind !== "habit" || days.length > 0) && (kind !== "goal" || named.length > 0);
  const save = () =>
    onSave({
      id: first?.id,
      kind,
      title: title.trim(),
      days: kind === "habit" ? [...days].sort() : [],
      day: kind === "event" ? on || day : kind === "goal" ? on || null : null,
      at: kind === "goal" ? null : at || null,
      steps: kind === "goal" ? named.map(({ name, done }) => ({ name: name.trim(), done })) : [],
    });
  const field = "field h-12 w-full min-w-0 px-1 text-[16px] outline-none";
  return (
    <div className="pb-2">
      <h2 className="text-[22px] font-bold">{first ? "고치기" : "새로 적기"}</h2>
      {!first && <Slot label="종류" className="mt-4" value={kind} options={KINDS} onChange={setKind} />}
      <p className="mt-2 text-[14px] text-sub">{HINT[kind]}</p>
      <input aria-label="이름" value={title} maxLength={PLAN_NAME_MAX} placeholder={NAME[kind]} onChange={(e) => setTitle(e.target.value)} className={cx(field, "mt-2 text-[19px] font-bold")} />
      {kind === "habit" && !first && !title && (
        <div className="-mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {IDEAS.map((i) => (
            <button key={i} onClick={() => setTitle(i)} className="key key-sm h-11 shrink-0 px-3.5 text-[14px] font-semibold">
              {i}
            </button>
          ))}
        </div>
      )}
      {kind === "habit" && (
        <div role="group" aria-label="되풀이할 요일" className="mt-4 flex gap-1.5">
          {ORDER.map((d) => {
            const has = days.includes(d);
            return (
              <button key={d} aria-label={`${WEEK[d]}요일`} aria-pressed={has} onClick={() => setDays(has ? days.filter((x) => x !== d) : [...days, d])} className={cx("key-sm h-12 min-w-0 flex-1 text-[15px] font-semibold", has ? "grad-primary key-down" : "key")}>
                {WEEK[d]}
              </button>
            );
          })}
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-4">
        {kind !== "habit" && (
          <label className="block text-[14px] font-semibold">
            {kind === "event" ? "날짜" : "언제까지 (없어도 돼요)"}
            <input type="date" value={on || (kind === "event" ? day : "")} onChange={(e) => setOn(e.target.value)} className={field} />
          </label>
        )}
        {kind !== "goal" && (
          <label className="block text-[14px] font-semibold">
            시각 (없어도 돼요)
            <input type="time" value={at} onChange={(e) => setAt(e.target.value)} className={field} />
          </label>
        )}
      </div>
      {kind === "goal" && (
        <div className="mt-4">
          <h3 className="text-[14px] font-semibold">단계</h3>
          <ol>
            {steps.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2">
                <span className="num w-5 shrink-0 text-center text-[14px] text-sub">{i + 1}</span>
                <input
                  aria-label={`${i + 1}번째 단계`}
                  value={s.name}
                  maxLength={PLAN_NAME_MAX}
                  placeholder={["단어장 한 권 끝내기", "모의고사 세 번", "시험 접수하기"][i] ?? "다음 단계"}
                  onChange={(e) => setSteps(steps.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)))}
                  className={field}
                />
                {steps.length > 1 && (
                  <button aria-label={`${i + 1}번째 단계 빼기`} onClick={() => setSteps(steps.filter((x) => x.id !== s.id))} className="-mr-2 flex size-11 shrink-0 items-center justify-center text-sub">
                    <IconClose size={14} />
                  </button>
                )}
              </li>
            ))}
          </ol>
          {steps.length < PLAN_STEPS_MAX && (
            <button onClick={() => (setSteps([...steps, { id: next, name: "", done: false }]), setNext(next + 1))} className="mt-1 flex min-h-11 items-center gap-2 text-[14px] font-semibold text-ink-2">
              <IconPlus size={13} /> 단계 더하기
            </button>
          )}
        </div>
      )}
      <Button className="mt-6" disabled={!ready} loading={saving} onClick={save}>
        {first ? "저장" : "적어 두기"}
      </Button>
      {first && (
        <button onClick={() => onDelete(first)} disabled={saving} className="mx-auto mt-1 block min-h-11 px-4 text-[14px] text-danger underline underline-offset-4">
          지우기
        </button>
      )}
    </div>
  );
}
