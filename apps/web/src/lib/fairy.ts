// 페어리 키우기 규칙: 자라는 단계, 열리는 방과 장식, 그날 할 일, 페어리가 하는 말

import type { Fairy, Plan, PlanCheck } from "@/lib/types";
import { shiftDay } from "./date";

/** from = 별사탕을 이만큼 먹으면 이 모습 */
export const STAGES = [
  { from: 0, label: "봉오리" },
  { from: 3, label: "아기 요정" },
  { from: 14, label: "꼬마 요정" },
  { from: 36, label: "요정" },
  { from: 80, label: "빛의 요정" },
] as const;
export const stageOf = (fed: number) => STAGES.reduce((at, s, i) => (fed >= s.from ? i : at), 0);
/** 다음 모습까지: 남은 개수와 채운 정도(0~1). 다 자랐으면 null */
export function growth(fed: number) {
  const at = stageOf(fed);
  const next = STAGES[at + 1];
  if (!next) return null;
  return { left: next.from - fed, rate: (fed - STAGES[at].from) / (next.from - STAGES[at].from), label: next.label };
}

export const ROOMS = {
  room: { label: "내 방", from: 0 },
  meadow: { label: "꽃밭", from: 8 },
  clouds: { label: "구름 위", from: 24 },
  night: { label: "달밤 호수", from: 50 },
} as const;
export type RoomId = keyof typeof ROOMS;
export const roomOf = (v: string): RoomId => (v in ROOMS ? (v as RoomId) : "room");
export const WEARS = {
  ribbon: { label: "리본", from: 5 },
  glasses: { label: "안경", from: 18 },
  beret: { label: "베레모", from: 30 },
  crown: { label: "왕관", from: 60 },
} as const;
export type WearId = keyof typeof WEARS;
export const wearOf = (v: string): WearId | null => (v in WEARS ? (v as WearId) : null);
/** 이번 별사탕으로 새로 열린 것들 */
export const opened = (before: number, after: number) => [...Object.values(ROOMS), ...Object.values(WEARS)].filter((x) => x.from > before && x.from <= after).map((x) => x.label);

const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
export const isDone = (checks: PlanCheck[], id: string, day: string) => checks.some((c) => c.plan_id === id && c.day === day);
/** 그날 할 일과 일정. 시각이 있는 것부터 이른 순서로. 해낸 기록이 있으면 요일을 바꿨어도 보임 */
export const plansOn = (plans: Plan[], checks: PlanCheck[], day: string) =>
  plans
    .filter((p) => (p.kind === "event" ? p.day === day : p.kind === "habit" && ((p.days.includes(weekday(day)) && p.since <= day && (!p.until || day <= p.until)) || isDone(checks, p.id, day))))
    .sort((a, b) => (a.at ?? "99").localeCompare(b.at ?? "99"));
/** 마감까지. "D-3" · "오늘까지" · "2일 지남" */
export function dday(day: string, today: string) {
  const n = Math.round((Date.parse(day) - Date.parse(today)) / 86400000);
  return n > 0 ? `D-${n}` : n === 0 ? "오늘까지" : `${-n}일 지남`;
}
/** 할 일을 모두 해낸 날이 어제까지 (오늘도 다 했으면 오늘까지) 며칠 이어졌는지. 할 일이 없던 날은 건너뜀 */
export function streak(plans: Plan[], checks: PlanCheck[], today: string, back = 60) {
  let n = 0;
  for (let i = 0; i <= back; i++) {
    const day = shiftDay(today, -i);
    const list = plansOn(plans, checks, day);
    if (!list.length) continue;
    if (list.every((p) => isDone(checks, p.id, day))) n++;
    else if (i) break;
  }
  return n;
}
export const timeLabel = (at: string) => {
  const [h, m] = at.split(":").map(Number);
  return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}시${m ? ` ${m}분` : ""}`;
};

export const asleep = (hour: number) => hour >= 23 || hour < 6;
/** 말풍선 한마디. 다그치지 않음 */
export function sayOf(f: Fairy, plans: Plan[], checks: PlanCheck[], today: string, now: { hour: number; minute: number }) {
  if (f.fed === 0) return "별사탕을 먹으면 피어날 것 같아요";
  if (asleep(now.hour)) return "새근새근…";
  if (f.candies > 0) return f.candies > 1 ? `별사탕이 ${f.candies}개나 있어요!` : "그 별사탕, 제 거예요?";
  const list = plansOn(plans, checks, today);
  const left = list.filter((p) => !isDone(checks, p.id, today));
  const clock = `${String(now.hour).padStart(2, "0")}:${String(now.minute).padStart(2, "0")}`;
  const soon = left.find((p) => p.at && p.at >= clock);
  if (soon) return `${timeLabel(soon.at!)}에 ${soon.title}!`;
  if (list.length && !left.length) return "오늘 할 일을 다 했어요!";
  if (left.length) return left.length === 1 ? `${left[0].title}, 하나 남았어요` : `오늘은 ${left.length}개가 남았어요`;
  const near = plans.filter((p) => p.kind === "goal" && p.day && p.day >= today && p.steps.some((s) => !s.done)).sort((a, b) => a.day!.localeCompare(b.day!))[0];
  if (near) return `${near.title}까지 ${dday(near.day!, today)}`;
  return "오늘은 무엇을 해 볼까요?";
}
